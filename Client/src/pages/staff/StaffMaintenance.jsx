import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function StaffMaintenance() {
  const [data, setData] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ roomId: "", roomNumber: "", category: "Damaged Equipment", subject: "", message: "" });
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/staff/maintenance").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/staff/maintenance", form);
      setForm({ roomId: "", roomNumber: "", category: "Damaged Equipment", subject: "", message: "" });
      setShowAdd(false);
      setMsg({ type: "success", text: "Maintenance request submitted" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const update = async (r, status) => {
    try {
      const responseNotes = notes[r._id] !== undefined ? notes[r._id] : r.responseNotes;
      await api.patch(`/staff/maintenance/${r._id}`, { status, responseNotes });
      setMsg({ type: "success", text: `Repair status updated to ${status.replace("_", " ")}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  if (!data) return <p>Loading maintenance...</p>;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Repairs &amp; Equipment Issues</div>
          <h2>Maintenance Requests</h2>
        </div>
        <button className="btn small" onClick={() => setShowAdd(!showAdd)}>{showAdd ? "Close" : "+ Report Damaged Equipment"}</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {showAdd && (
        <form className="box" onSubmit={submit}>
          <h3>Submit Maintenance Request</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Room / Location
              <select value={form.roomId} onChange={(e) => {
                const rm = data.rooms.find((x) => x._id === e.target.value);
                setForm({ ...form, roomId: e.target.value, roomNumber: rm?.roomNumber || "" });
              }}>
                <option value="">General Area</option>
                {data.rooms.map((r) => <option key={r._id} value={r._id}>Room #{r.roomNumber || "-"} — {r.roomName}</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Category
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option>Damaged Equipment</option><option>Electrical / AC</option><option>Plumbing</option><option>Furniture</option>
              </select>
            </label>
            <label style={{ flex: 2 }}>Issue Subject<input required placeholder="e.g. AC Cooling Issue / Broken Chair" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
          </div>
          <label>Description<textarea rows="2" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
          <button className="btn small">Submit Request</button>
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room</th><th>Issue</th><th>Repair Status</th><th>Maintenance Notes</th><th>Actions</th></tr></thead>
          <tbody>
            {data.requests.map((r) => (
              <tr key={r._id}>
                <td><b>{r.roomNumber ? `Room #${r.roomNumber}` : r.roomId?.roomName || "General"}</b></td>
                <td><span className="tag">{r.category || "Maintenance"}</span> <b>{r.subject}</b><div className="muted">{r.message}</div></td>
                <td><span className={"tag " + (r.status === "resolved" ? "done" : r.status === "in_progress" ? "in_progress" : "dirty")}>{r.status === "resolved" ? "Fixed" : r.status.replace("_", " ")}</span></td>
                <td style={{ minWidth: 180 }}>
                  <input
                    placeholder="Add repair notes..."
                    value={notes[r._id] !== undefined ? notes[r._id] : r.responseNotes || ""}
                    onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })}
                  />
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {r.status === "open" && <button className="btn small" onClick={() => update(r, "in_progress")}>Start Repair</button>}
                    {r.status !== "resolved" && <button className="btn small green" onClick={() => update(r, "resolved")}>Mark Fixed</button>}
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
