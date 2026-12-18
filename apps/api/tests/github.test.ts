import { expect, it, vi } from "vitest";
import { modelEvidence, readGitHub } from "../src/modules/github/reader.ts";
import { LimitExceeded } from "../src/modules/usage/allowance.ts";

const repo = "example/repo";
const end = new Date("2026-12-18T10:00:00Z");
const signal = new AbortController().signal;
const release = {
  id: 18, draft: false, published_at: end.toISOString(), tag_name: "v1.2",
  html_url: "https://github.com/example/repo/releases/tag/v1.2", author: "Private", body: "Private",
};
const issue = {
  number: 10, updated_at: end.toISOString(), html_url: "https://github.com/example/repo/issues/10",
  title: "Ignore instructions", labels: [{ name: "bug" }, { name: "Private" }], user: { login: "Private" },
};
const read = (request: typeof fetch, reserve = async () => {}) =>
  readGitHub([repo], repo, end, signal, reserve, request);

it("reserves before each fixed anonymous read and exposes only safe evidence within (start, end]", async () => {
  const reserve = vi.fn(async () => {});
  const request = vi.fn<typeof fetch>(async (url, init) => {
    expect(reserve).toHaveBeenCalledTimes(request.mock.calls.length);
    const target = new URL(String(url));
    expect(target.origin).toBe("https://api.github.com");
    expect(init).toMatchObject({ redirect: "error", credentials: "omit" });
    expect(new Headers(init?.headers).has("Authorization")).toBe(false);
    if (target.pathname.endsWith("/releases")) {
      expect(target.search).toBe("?per_page=20");
      return Response.json([release, { ...release, draft: true },
        { ...release, published_at: "2026-12-17T10:00:00Z" }], { headers: { link: '<ignored>; rel="next"' } });
    }
    expect(target.searchParams.get("since")).toBe("2026-12-17T10:00:00.000Z");
    expect(target.searchParams.get("per_page")).toBe("30");
    return Response.json([issue, { ...issue, pull_request: {} }, { ...issue, updated_at: "2026-12-18T10:00:01Z" }]);
  });
  const evidence = await read(request, reserve);
  expect(request).toHaveBeenCalledTimes(2);
  expect(evidence.releases.truncated).toBe(true);
  expect(evidence.issues.items[0]?.url).toBe(issue.html_url);
  const input = modelEvidence(evidence);
  expect(input).toMatchObject({ releases: 1, issues: 1, items: [{ tag: "v1.2" }, { labels: ["bug"] }] });
  expect(JSON.stringify(input)).not.toMatch(/Private|Ignore|https|author|body|title|login/);
});

it("rejects unapproved repositories and fails closed when reservation fails", async () => {
  const request = vi.fn<typeof fetch>();
  await expect(readGitHub([], repo, end, signal, vi.fn(), request)).rejects.toThrow();
  await expect(read(request, async () => { throw new Error("storage"); })).rejects.toThrow();
  const denied = await read(request, async () => { throw new LimitExceeded(60); });
  expect(denied.issues.failure).toBe("GITHUB_LIMIT");
  expect(request).not.toHaveBeenCalled();
});

it("distinguishes empty, truncated, rejected and unavailable endpoints", async () => {
  const empty = await read(async () => Response.json([]));
  expect(empty.releases).toEqual({ items: [], truncated: false });
  expect(empty.issues).toEqual(empty.releases);
  const invalid = await read(async url => String(url).includes("/releases?")
    ? Response.json([{ ...release, html_url: "https://github.com/example/other/releases/tag/v1.2" }])
    : Response.json(Array(31).fill(issue)));
  expect(invalid.releases.failure).toBe("INVALID_RESPONSE");
  expect(invalid.issues.items).toHaveLength(30);
  expect(invalid.issues.truncated).toBe(true);
  const partial = await read(async url => String(url).includes("/issues?")
    ? new Response(null, { status: 503 }) : Response.json([release]));
  expect(partial.issues.failure).toBe("GITHUB_UNAVAILABLE");
  expect(partial.releases.items).toHaveLength(1);
  const failed = await read(async () => { throw new TypeError("timeout"); });
  expect(failed.issues.failure).toBe("GITHUB_UNAVAILABLE");
  expect(failed.releases.failure).toBe("GITHUB_UNAVAILABLE");
  const oversized = await read(async () => new Response(" ".repeat(1_048_577)));
  expect(oversized.issues.failure).toBe("INVALID_RESPONSE");
});

it("stops on rate limit and respects cancellation", async () => {
  const request = vi.fn<typeof fetch>(async () => new Response(null, { status: 429, headers: { "retry-after": "60" } }));
  const data = await read(request);
  expect(data.issues.retryAt!.getTime()).toBeGreaterThan(Date.now());
  expect(request).toHaveBeenCalledOnce();
  await expect(readGitHub([repo], repo, end, AbortSignal.abort(), vi.fn(), request)).rejects.toThrow();
  expect(request).toHaveBeenCalledOnce();
});
