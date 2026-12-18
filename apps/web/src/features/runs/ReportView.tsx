import { reportSchema, type Report } from "@greatbot/shared";
import { useContext, useEffect, useState } from "react";
import { apiRequest, WorkspaceSession } from "../../services/api.ts";

const titles = {
  ai: "AI summary", fixture: "Sample data", source_list: "Source list only", empty: "No matching activity",
};

function approved(source: Report["sources"][number], repos: readonly string[]) {
  const path = new URL(source.url).pathname;
  return repos.some(repo => source.id.startsWith("issue-")
    ? path === "/" + repo + "/issues/" + source.id.slice(6)
    : path.startsWith("/" + repo + "/releases/tag/"));
}

function Digest({ report, repos }: { report: Report; repos: readonly string[] }) {
  const [copy, setCopy] = useState<"done" | "manual">();
  const links = report.sources.map((source, index) =>
    approved(source, repos) ? `[${index + 1}]: ${source.url}` : "");
  const markdown = ["## " + titles[report.mode], report.markdown, links.filter(Boolean).join("\n")].join("\n\n");
  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopy("done");
    } catch {
      setCopy("manual");
    }
  }

  return <div className="report">
    <h3>{titles[report.mode]}</h3>
    <p>Coverage {report.windowStart && new Date(report.windowStart).toLocaleString()} through {new Date(report.windowEnd).toLocaleString()}</p>
    {report.reason && <p>Reason · {report.reason.replaceAll("_", " ")}</p>}
    {report.missing && <p>Excluded category · {report.missing}</p>}
    {report.truncated && <p>Limited coverage. Some entries were omitted.</p>}
    <p style={{ whiteSpace: "pre-wrap" }}>{report.markdown}</p>
    {!!links.length && <ol>{report.sources.map((source, index) => <li key={source.id}>
      {links[index] ? <a href={source.url} target="_blank" rel="noopener noreferrer">{source.id}</a> : "Link unavailable"}
      {" · "}{new Date(source.timestamp).toLocaleString()}
    </li>)}</ol>}
    <button onClick={() => void copyMarkdown()}>Copy as Markdown</button>
    {copy === "done" && <p role="status">Copied.</p>}
    {copy === "manual" && <label>Clipboard unavailable. Select and copy this Markdown.
      <textarea readOnly rows={6} value={markdown} onFocus={event => event.currentTarget.select()} />
    </label>}
  </div>;
}

type Props = { id: string; repos: readonly string[]; recheck: () => void };

export function ReportView({ id, repos, recheck }: Props) {
  const [report, setReport] = useState<Report>();
  const session = useContext(WorkspaceSession);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await apiRequest("/api/runs/" + id + "/report", {
          session, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
        });
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) return recheck();
        if (response.status === 409) return setError("Report not ready.");
        if (!response.ok) throw new Error();
        const result = reportSchema.parse(await response.json());
        if (!controller.signal.aborted) setReport(result);
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load a verified report.");
      }
    }
    void load();
    return () => controller.abort();
  }, [id, recheck, refresh, session]);
  if (error) return <p role="alert">{error} <button onClick={() => {
    setError(""); setRefresh(value => value + 1);
  }}>Retry report</button></p>;
  return report ? <Digest report={report} repos={repos} /> : <p role="status">Loading report…</p>;
}
