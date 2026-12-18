import { useState } from "react";
import "./sample.css";
import { Brand } from "./Brand.tsx";

const entries = [
  { kind: "Release", id: "v2.4.0", title: "Faster incremental builds",
    text: "The CLI now reuses unchanged modules. Check your cache settings before upgrading." },
  { kind: "Issue", id: "#184", title: "Windows paths break the cache",
    text: "A contributor traced repeated rebuilds to mixed path separators. A fix is under review." },
  { kind: "Issue", id: "#179", title: "Watch mode misses renamed files",
    text: "The team added a regression test for renames across nested folders." },
];
const steps = ["Daily task queued", "GitHub activity read", "Digest generated", "Report saved"];

export function Sample() {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const visible = entries.filter(item => (filter === "All" || filter === item.kind) &&
    [item.title, item.text, item.id].join(" ").toLowerCase().includes(search.trim().toLowerCase()));

  return <div className="sample">
    <Brand>
      <span className="sample-tag">Sample data</span>
      <a href="#/login">Sign in <span>· Invite only</span></a>
    </Brand>
    <main>
      <div className="sample-hero">
        <small>REPOSITORY MONITOR</small>
        <h1 tabIndex={-1}>What changed overnight?</h1>
        <p>GreatBot checks public repositories on a schedule and saves a digest of releases
          and issues, even when your browser is closed.</p>
        <svg viewBox="0 0 210 110" aria-hidden="true">
          <g stroke="#76c9a7" strokeWidth="3" fill="none">
            <path d="M8 86H76Q100 86 100 62T124 38H200M8 22H50Q74 22 74 46T98 70H200"/>
          </g>
          {[ [24,86], [51,22], [143,38], [177,70] ].map(([cx,cy]) =>
            <circle key={cx} cx={cx} cy={cy} r="7" fill="#153f39" stroke="#bdffcc" strokeWidth="4" />)}
        </svg>
      </div>
      <div className="sample-grid">
        <section aria-label="Sample digest">
          <h2>Daily digest <small>orbit-demo / toolkit</small></h2>
          <div className="filters">
            {["All", "Release", "Issue"].map(value => <button key={value} aria-pressed={filter === value}
              onClick={() => setFilter(value)}>{value === "All" ? value : value + "s"}</button>)}
            <input type="search" value={search} onChange={event => setSearch(event.target.value)}
              placeholder="Find in digest" aria-label="Find in digest" maxLength={80} />
          </div>
          <div role="status" className="sample-count">{visible.length} of {entries.length} updates</div>
          {visible.map(item => <article key={item.id}>
            <small>{item.kind} · {item.id}</small>
            <h3>{item.title}</h3><p>{item.text}</p>
          </article>)}
          {!visible.length && <article>No matching updates. <button onClick={() => {
            setSearch(""); setFilter("All");
          }}>Clear filters</button></article>}
        </section>
        <aside><section>
          <h2>Run timeline</h2>
          <ol>{steps.map((step, index) => <li key={step}><small>09:00:0{index * 2} IST</small>{step}</li>)}</ol>
        </section>
        <p>This interactive example uses fictional data. Filtering stays in your browser. Invited developers can sign in with GitHub to run real tasks.</p></aside>
      </div>
    </main>
  </div>;
}
