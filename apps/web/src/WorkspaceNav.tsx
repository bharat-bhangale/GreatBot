const destinations = [["tasks-title", "Tasks"], ["profiles", "Agents"], ["runs", "Recent runs"]] as const;

export function WorkspaceNav() {
  return <nav className="workspace-nav" aria-label="Workspace">
    {destinations.map(([id, label]) => <button key={id} onClick={() => {
      const heading = document.getElementById(id);
      heading?.focus();
      heading?.scrollIntoView({ block: "start" });
    }}>{label}</button>)}
  </nav>;
}
