import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function StaffTasks() {
  const [tasks, setTasks] = useState([]);
  const [tab, setTab] = useState("active");
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/staff/tasks").then((r) => setTasks(r.data.tasks));
  useEffect(() => { load(); }, []);

  const act = async (t, status) => {
    try {
      const note = notes[t._id] !== undefined ? notes[t._id] : t.notes;
      await api.patch(`/staff/tasks/${t._id}`, { status, notes: note });
      setMsg({ type: "success", text: `Task "${t.title}" marked ${status.replace("_", " ")}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const reportProblem = async (t) => {
    const problemReport = prompt(`Describe the problem with "${t.title}":`, t.problemReport || "");
    if (!problemReport) return;
    try {
      await api.patch(`/staff/tasks/${t._id}`, { problemReport, status: "incomplete" });
      setMsg({ type: "success", text: "Problem reported to management" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const shown = tab === "active"
    ? tasks.filter((t) => t.status !== "done")
    : tab === "history"
      ? tasks.filter((t) => t.status === "done")
      : tasks;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Assigned Duties &amp; Completion Notes</div>
          <h2>My Tasks</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        <button className={"tab " + (tab === "active" ? "active" : "")} onClick={() => setTab("active")}>Active Tasks ({tasks.filter((t) => t.status !== "done").length})</button>
        <button className={"tab " + (tab === "history" ? "active" : "")} onClick={() => setTab("history")}>Task History ({tasks.filter((t) => t.status === "done").length})</button>
        <button className={"tab " + (tab === "all" ? "active" : "")} onClick={() => setTab("all")}>All ({tasks.length})</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Task &amp; Deadline</th><th>Priority</th><th>Status</th><th>Completion Notes</th><th>Actions</th></tr></thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t._id}>
                <td>
                  <b>{t.title}</b> {t.isUrgent && <span className="tag high">Urgent</span>}
                  <div className="muted">{t.roomId ? `Room #${t.roomId.roomNumber || "-"} (${t.roomId.roomName}) — ` : ""}{t.description}</div>
                  {t.deadline && <div className="muted" style={{ color: "var(--gold)" }}>Due: {new Date(t.deadline).toLocaleDateString()}</div>}
                  {t.problemReport && <div style={{ color: "#9b3322", fontSize: 13 }}>Problem: {t.problemReport}</div>}
                </td>
                <td><span className={"tag " + t.priority}>{t.priority}</span></td>
                <td><span className={"tag " + (t.status === "incomplete" ? "dirty" : t.status)}>{t.status.replace("_", " ")}</span></td>
                <td style={{ minWidth: 180 }}>
                  <input
                    placeholder="Completion notes..."
                    value={notes[t._id] !== undefined ? notes[t._id] : t.notes || ""}
                    onChange={(e) => setNotes({ ...notes, [t._id]: e.target.value })}
                  />
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {t.status === "pending" && <button className="btn small primary" onClick={() => act(t, "accepted")}>Accept</button>}
                    {["pending", "accepted", "incomplete"].includes(t.status) && <button className="btn small" onClick={() => act(t, "in_progress")}>Start</button>}
                    {t.status !== "done" && <button className="btn small green" onClick={() => act(t, "done")}>Complete</button>}
                    {t.status !== "done" && <button className="btn small red" onClick={() => reportProblem(t)}>Report Problem</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
