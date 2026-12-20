import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const empty = { title: "", description: "", roomId: "", assignedRole: "staff", priority: "medium" };

export default function StaffPanel() {
  const [tasks, setTasks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(empty);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => {
    api.get("/tasks").then((r) => setTasks(r.data.tasks));
    api.get("/housekeeping/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post("/tasks", form);
      setForm(empty);
      setShowForm(false);
      setMsg("Task created");
      load();
    } catch (err) { setMsg(errMsg(err)); }
  };

  const setStatus = async (id, status) => {
    await api.patch(`/tasks/${id}`, { status });
    load();
  };

  const remove = async (id) => {
    if (!confirm("Delete this task?")) return;
    await api.delete(`/tasks/${id}`);
    load();
  };

  const shown = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Operations &amp; Maintenance</div>
          <h2>Staff Panel</h2>
        </div>
        <button className="btn" onClick={() => setShowForm(!showForm)}>{showForm ? "Close Form" : "+ New Task"}</button>
      </div>

      <div className="stats">
        <div className="stat"><b>{tasks.filter((t) => t.status === "pending").length}</b>Pending Tasks</div>
        <div className="stat"><b>{tasks.filter((t) => t.status === "in_progress").length}</b>In Progress</div>
        <div className="stat"><b>{tasks.filter((t) => t.status === "done").length}</b>Completed</div>
        <div className="stat"><b>{rooms.filter((r) => r.cleaningStatus === "maintenance").length}</b>Maintenance Rooms</div>
      </div>

      {msg && <div className="success">{msg}</div>}

      {showForm && (
        <form className="box" onSubmit={create}>
          <h3>Assign New Task</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Task Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Fix AC, Deliver Extra Pillows" /></label>
            <label style={{ flex: 1 }}>Assign To
              <select value={form.assignedRole} onChange={(e) => setForm({ ...form, assignedRole: e.target.value })}>
                <option value="staff">Staff</option>
                <option value="housekeeping">Housekeeping</option>
                <option value="receptionist">Receptionist</option>
              </select>
            </label>
            <label style={{ flex: 1 }}>Priority
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
          <label>Room (optional)
            <select value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
              <option value="">General / No specific room</option>
              {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName}</option>)}
            </select>
          </label>
          <label>Description<textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <button className="btn">Create Task</button>
        </form>
      )}

      <div className="tabs">
        {[["all", "All Tasks"], ["pending", "Pending"], ["in_progress", "In Progress"], ["done", "Done"]].map(([k, label]) => (
          <button key={k} className={"tab " + (filter === k ? "active" : "")} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Task</th><th>Room / Hotel</th><th>Assigned</th><th>Priority</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t._id}>
                <td><b>{t.title}</b><br /><span className="muted">{t.description}</span></td>
                <td>{t.roomId?.roomName || "General"}<br /><span className="muted">{t.hotelId?.name || "-"}</span></td>
                <td><span className="tag">{t.assignedRole}</span></td>
                <td><span className={"tag " + t.priority}>{t.priority}</span></td>
                <td><span className={"tag " + t.status}>{t.status.replace("_", " ")}</span></td>
                <td>
                  {t.status === "pending" && <button className="btn small" onClick={() => setStatus(t._id, "in_progress")}>Start</button>}{" "}
                  {t.status !== "done" && <button className="btn small green" onClick={() => setStatus(t._id, "done")}>Done</button>}{" "}
                  <button className="btn small red" onClick={() => remove(t._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="muted" style={{ marginTop: 12 }}>No tasks found.</p>}
      </div>
    </>
  );
}
