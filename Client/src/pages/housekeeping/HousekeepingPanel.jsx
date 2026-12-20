import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const STATUSES = ["clean", "dirty", "cleaning", "maintenance"];

export default function HousekeepingPanel() {
  const [rooms, setRooms] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState("");

  const load = () => {
    api.get("/housekeeping/rooms").then((r) => setRooms(r.data.rooms));
    api.get("/tasks?role=housekeeping").then((r) => setTasks(r.data.tasks));
  };
  useEffect(() => { load(); }, []);

  const updateRoom = async (room, cleaningStatus) => {
    try {
      const housekeepingNote = notes[room._id] !== undefined ? notes[room._id] : room.housekeepingNote;
      await api.patch(`/housekeeping/rooms/${room._id}`, { cleaningStatus, housekeepingNote });
      setMsg(`Updated ${room.roomName} to ${cleaningStatus}`);
      load();
    } catch (err) { setMsg(errMsg(err)); }
  };

  const updateTask = async (id, status) => {
    await api.patch(`/tasks/${id}`, { status });
    load();
  };

  const shown = filter === "all" ? rooms : rooms.filter((r) => r.cleaningStatus === filter);

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Room Care &amp; Sanitization</div>
          <h2>Housekeeping Panel</h2>
        </div>
        <span className="tag active">{rooms.length} Total Rooms</span>
      </div>

      <div className="stats">
        <div className="stat"><b>{rooms.filter((r) => r.cleaningStatus === "dirty").length}</b>Dirty / Needs Clean</div>
        <div className="stat"><b>{rooms.filter((r) => r.cleaningStatus === "cleaning").length}</b>In Progress</div>
        <div className="stat"><b>{rooms.filter((r) => r.cleaningStatus === "clean").length}</b>Clean &amp; Ready</div>
        <div className="stat"><b>{rooms.filter((r) => r.cleaningStatus === "maintenance").length}</b>Maintenance</div>
      </div>

      {msg && <div className="success">{msg}</div>}

      <div className="tabs">
        {[["all", "All Rooms"], ["dirty", "Dirty"], ["cleaning", "Cleaning"], ["clean", "Clean"], ["maintenance", "Maintenance"]].map(([k, label]) => (
          <button key={k} className={"tab " + (filter === k ? "active" : "")} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap" style={{ marginBottom: 40 }}>
        <table>
          <thead>
            <tr><th>Hotel &amp; Room</th><th>Type</th><th>Status</th><th>Housekeeping Note</th><th>Update Status</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r._id}>
                <td><b>{r.roomName}</b><br /><span className="muted">{r.hotelId?.name} ({r.hotelId?.city})</span></td>
                <td>{r.roomType || "-"}</td>
                <td><span className={"tag " + r.cleaningStatus}>{r.cleaningStatus}</span></td>
                <td style={{ minWidth: 200 }}>
                  <input
                    placeholder="Add note..."
                    value={notes[r._id] !== undefined ? notes[r._id] : r.housekeepingNote || ""}
                    onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })}
                  />
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        className={"btn small " + (r.cleaningStatus === s ? "primary" : "gray")}
                        onClick={() => updateRoom(r, s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Assigned Housekeeping Tasks</h3>
      {tasks.map((t) => (
        <div className="box row" key={t._id}>
          <div>
            <b>{t.title}</b> <span className={"tag " + t.priority}>{t.priority}</span> <span className={"tag " + t.status}>{t.status.replace("_", " ")}</span>
            <p className="muted">{t.roomId?.roomName ? `${t.hotelId?.name} — ${t.roomId.roomName}: ` : ""}{t.description}</p>
          </div>
          <div>
            {t.status === "pending" && <button className="btn small" onClick={() => updateTask(t._id, "in_progress")}>Start</button>}{" "}
            {t.status !== "done" && <button className="btn small green" onClick={() => updateTask(t._id, "done")}>Mark Done</button>}
          </div>
        </div>
      ))}
      {!tasks.length && <p className="muted">No housekeeping tasks right now.</p>}
    </>
  );
}
