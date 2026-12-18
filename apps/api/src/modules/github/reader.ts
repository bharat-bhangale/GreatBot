import { taskWriteSchemas } from "@greatbot/shared";
import { z } from "zod";
import { LimitExceeded } from "../usage/allowance.ts";

const maximumBytes = 1_048_576;
export const safeTag = z.string().regex(/^v?\d{1,6}(?:\.\d{1,6}){0,3}(?:-(?:alpha|beta|rc)\.?\d{0,4})?$/);
export const approvedLabel = z.enum(["bug", "enhancement", "documentation", "good first issue", "help wanted"]);
const release = z.object({
  id: z.int().positive(), draft: z.boolean(), published_at: z.iso.datetime().nullable(),
  html_url: z.string(), tag_name: z.string(),
});
const issue = z.object({
  number: z.int().positive(), updated_at: z.iso.datetime(), html_url: z.string(),
  pull_request: z.unknown().optional(), labels: z.array(z.object({ name: z.string() })).default([]),
});

export type Source = {
  id: string; url: string; timestamp: string; tag?: string; labels?: string[];
};
type Category = "issues" | "releases";
type Failure = "GITHUB_LIMIT" | "GITHUB_UNAVAILABLE" | "GITHUB_DENIED" | "INVALID_RESPONSE";
type Page = { items: Source[]; truncated: boolean; failure?: Failure; retryAt?: Date };
export type Evidence = { releases: Page; issues: Page; start: string; end: string };

async function readArray(response: Response, signal: AbortSignal) {
  if (!response.body) throw new Error("Empty response");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body) {
    signal.throwIfAborted();
    size += chunk.byteLength;
    if (size > maximumBytes) throw new Error("Response exceeds byte limit");
    chunks.push(chunk);
  }
  return z.array(z.unknown()).parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
}

function source(kind: Category, raw: unknown, repo: string): Source | null {
  const prefix = "https://github.com/" + repo;
  if (kind === "issues") {
    const item = issue.parse(raw);
    if (item.pull_request !== undefined) return null;
    const url = prefix + "/issues/" + item.number;
    if (item.html_url.toLowerCase() !== url) throw new Error("Untrusted issue link");
    const approved = item.labels.map(label => label.name).filter(label => approvedLabel.safeParse(label).success);
    return { id: "issue-" + item.number, url, timestamp: item.updated_at, labels: [...new Set(approved)] };
  }
  const item = release.parse(raw);
  if (item.draft || !item.published_at) return null;
  const tag = safeTag.parse(item.tag_name);
  const slug = "/releases/tag/" + tag;
  if (!item.html_url.endsWith(slug) || item.html_url.slice(0, -slug.length).toLowerCase() !== prefix) {
    throw new Error("Untrusted release link");
  }
  return { id: "release-" + item.id, url: prefix + slug, timestamp: item.published_at, tag };
}

function unavailable(failure: Failure, retryAt?: Date): Page {
  return { items: [], truncated: false, failure, retryAt };
}

function retryTime(headers: Headers) {
  const value = headers.get("retry-after");
  const until = value && /^\d+$/.test(value) ? Date.now() + Number(value) * 1000 : Date.parse(value ?? "");
  const reset = Number(headers.get("x-ratelimit-reset")) * 1000;
  const at = Math.max(until || 0, reset || 0);
  if (at > Date.now() && Number.isFinite(new Date(at).getTime())) return new Date(at);
}

export async function readGitHub(
  allowed: readonly string[], repository: string, scheduledFor: Date, signal: AbortSignal,
  reserve: () => Promise<void>, request: typeof fetch = fetch,
): Promise<Evidence> {
  const repo = taskWriteSchemas(allowed).create.shape.repo.parse(repository);
  const path = repo.split("/").map(encodeURIComponent).join("/");
  const end = scheduledFor.toISOString();
  const start = new Date(scheduledFor.getTime() - 86_400_000).toISOString();

  async function page(kind: Category): Promise<Page> {
    const limit = kind === "issues" ? 30 : 20;
    const url = new URL(`https://api.github.com/repos/${path}/${kind}`);
    url.searchParams.set("per_page", String(limit));
    if (kind === "issues") {
      for (const [k, v] of Object.entries({ state: "all", sort: "updated", direction: "desc", since: start })) {
        url.searchParams.set(k, v);
      }
    }
    signal.throwIfAborted();
    try {
      await reserve();
    } catch (error) {
      if (!(error instanceof LimitExceeded)) throw error;
      return unavailable("GITHUB_LIMIT", new Date(Date.now() + (error.retryAfter ?? 3600) * 1000));
    }
    signal.throwIfAborted();
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(10_000)]);
    try {
      const response = await request(url, {
        signal: deadline, redirect: "error", credentials: "omit",
        headers: {
          Accept: "application/vnd.github+json", "User-Agent": "GreatBot-public-digest",
          "X-GitHub-Api-Version": "2026-03-10",
        },
      });
      if (!response.ok) {
        await response.body?.cancel();
        const limited = response.status === 429 || (response.status === 403 &&
          (response.headers.has("retry-after") || response.headers.get("x-ratelimit-remaining") === "0"));
        if (limited) return unavailable("GITHUB_LIMIT", retryTime(response.headers));
        return response.status >= 500 ? unavailable("GITHUB_UNAVAILABLE",
          response.headers.has("retry-after") ? retryTime(response.headers) : undefined) : unavailable("GITHUB_DENIED");
      }
      const rows = await readArray(response, deadline);
      const items: Source[] = [];
      let truncated = rows.length > limit || /rel="next"/.test(response.headers.get("link") ?? "");
      let rejected = 0;
      for (const row of rows.slice(0, limit)) {
        try {
          const item = source(kind, row, repo);
          if (item && Date.parse(item.timestamp) > Date.parse(start) && Date.parse(item.timestamp) <= scheduledFor.getTime()) {
            items.push(item);
          }
        } catch {
          rejected++;
          truncated = true;
        }
      }
      if (rejected && !items.length) return unavailable("INVALID_RESPONSE");
      return { items, truncated };
    } catch (error) {
      signal.throwIfAborted();
      return unavailable(error instanceof TypeError || deadline.aborted ? "GITHUB_UNAVAILABLE" : "INVALID_RESPONSE");
    }
  }
  const releases = await page("releases");
  const issues = releases.failure === "GITHUB_LIMIT" ? unavailable("GITHUB_LIMIT", releases.retryAt) : await page("issues");
  return { releases, issues, start, end };
}

export function modelEvidence({ releases, issues }: Evidence) {
  const items = [...releases.items, ...issues.items].map(({ id, timestamp, tag, labels }) =>
    ({ id, timestamp, tag, labels }));
  return { releases: releases.items.length, issues: issues.items.length, items };
}
