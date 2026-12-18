import { taskSchema, updateScheduleSchema, type CurrentUser, type Task } from "@greatbot/shared";
import { useState } from "react";
import { apiRequest } from "../../services/api.ts";

type Props = {
  task: Task;
  user: CurrentUser;
  locked: boolean;
  active: boolean;
  recheck: () => void;
  onSave: (task: Task) => void;
};

export function Schedule({ task, user, locked, active, recheck, onSave }: Props) {
  const { schedule, version } = task;
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState(schedule.time ?? "09:00");
  const [timeZone, setZone] = useState(schedule.timeZone ?? "Asia/Kolkata");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = "/api/tasks/" + task.id;

  async function save(action: "enable" | "pause" | "reload") {
    const input = updateScheduleSchema.safeParse(action === "enable"
      ? { version, enabled: true, time, timeZone } : { version, enabled: false });
    if (!input.success) return setError("Use a five-minute increment and a valid IANA time zone.");
    if (busy || locked) return;
    setBusy(true);
    setError("");
    try {
      const response = action === "reload" ? await apiRequest(path, { session: user }) : await apiRequest(path + "/schedule", {
        method: "PATCH", session: user, headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      if (response.status === 401 || response.status === 403) return recheck();
      if (response.status === 409) return setError("Check the agent and reload the latest task.");
      if (response.status === 429) return setError("Schedule capacity reached. Pause another schedule first.");
      if (response.status === 503) return setError("Scheduling is unavailable. Check the server settings.");
      if (!response.ok) throw new Error("Schedule request failed");
      onSave(taskSchema.parse(await response.json()));
      setOpen(false);
    } catch {
      setError("Couldn’t confirm schedule. Reload before retrying.");
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || locked;
  return <>
    <button disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)}>Schedule</button>
    {schedule.enabled && <p>Next daily run · {new Date(schedule.nextRunAt).toLocaleString("en-GB", {
      timeZone: schedule.timeZone, dateStyle: "medium", timeStyle: "short",
    })} ({schedule.timeZone})</p>}
    {open && <form className="task-form" onSubmit={event => { event.preventDefault(); void save("enable"); }}>
      <label>Daily time <input type="time" step="300" value={time} required disabled={disabled}
        onChange={event => setTime(event.target.value)} /></label>
      <label>IANA time zone <input value={timeZone} required maxLength={100} disabled={disabled}
        onChange={event => setZone(event.target.value)} /></label>
      <button disabled={disabled || !active}>{schedule.enabled ? "Update daily" : schedule.time ? "Resume daily" : "Enable daily"}</button>
      {schedule.enabled && <button type="button" disabled={disabled} onClick={() => void save("pause")}>Pause</button>}
      {busy && <p role="status">Checking schedule…</p>}
      {error && <p role="alert">{error} <button type="button" disabled={disabled}
        onClick={() => void save("reload")}>Reload task</button></p>}
    </form>}
  </>;
}
