import { reportSchema, type Report } from "@greatbot/shared";
import type { Evidence } from "../github/reader.ts";

export class SourceError extends Error {
  readonly code: string;
  readonly retryAt?: Date;
  constructor(evidence: Evidence) {
    const pages = [evidence.releases, evidence.issues];
    const failure = pages.find(page => page.failure === "GITHUB_DENIED" || page.failure === "INVALID_RESPONSE")
      ?? pages.find(page => page.failure === "GITHUB_LIMIT") ?? evidence.issues;
    super("No usable GitHub endpoint");
    this.code = failure.failure ?? "GITHUB_UNAVAILABLE";
    const reset = Math.max(...pages.map(page => page.retryAt?.getTime() ?? 0));
    if (reset) this.retryAt = new Date(reset);
  }
}

export function sourceReport(data: Evidence, reason?: string): Report {
  const missing = data.releases.failure ? "releases" : data.issues.failure ? "issues" : undefined;
  if (data.releases.failure && data.issues.failure) throw new SourceError(data);
  const all = [...data.releases.items, ...data.issues.items];
  const items = [...new Map(all.map(item => [item.id, item])).values()].slice(0, 8);
  const empty = !missing && !items.length;
  const lines = items.map(({ id, tag, timestamp, labels }, i) =>
    `- ${tag ?? id} · ${timestamp}${labels?.length ? " · " + labels.join(", ") : ""} [${i + 1}]`);
  return reportSchema.parse({
    mode: empty ? "empty" : "source_list", windowStart: data.start, windowEnd: data.end,
    missing, reason: missing ? "INCOMPLETE_SOURCES" : reason,
    markdown: empty ? "No matching activity in this 24-hour window." :
      lines.join("\n") || "No matching items in the available category. Coverage is incomplete.",
    sources: items.map(({ id, url, timestamp }) => ({ id, url, timestamp })),
    truncated: data.releases.truncated || data.issues.truncated || all.length > items.length,
  });
}
