import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function StaffGuestRequests() {
  const [requests, setRequests] = useState([]);
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/staff/guest-requests").then((r) => setRequests(r.data.requests));
  useEffect(() => { load(); }, []);

  const update = async (r, body, text) => {
    try {
      const responseNotes = notes[r._id] !== undefined ? notes[r._id] : r.responseNotes;
      await api.patch(`/staff/guest-requests/${r._id}`, { ...body, responseNotes });
      setMsg({ type: "success", text });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Guest Assistance &amp; Extra Amenities</div>
          <h2>Guest Requests</h2>
        </div>
        <span className="tag active">{requests.filter((r) => r.status !== "resolved").length} Active</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room &amp; Guest</th><th>Request Details</th><th>Status</th><th>Response Notes</th><th>Actions / Forward</th></tr></thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r._id}>
                <td><b>{r.roomNumber ? `Room #${r.roomNumber}` : r.roomId?.roomName || "-"}</b><br /><span className="muted">{r.guestName || "Guest"}</span></td>
                <td>
                  <span className="tag">{r.category || r.type.replace("_", " ")}</span> <b>{r.subject}</b>
                  <div className="muted">{r.message}</div>
                  {r.forwardedTo && <div className="muted" style={{ color: "var(--gold)" }}>Forwarded to: {r.forwardedTo}</div>}
                </td>
                <td><span className={"tag " + (r.status === "resolved" ? "done" : r.status === "in_progress" ? "in_progress" : "pending")}>{r.status.replace("_", " ")}</span></td>
                <td style={{ minWidth: 180 }}>
                  <input
                    placeholder="Add response note..."
                    value={notes[r._id] !== undefined ? notes[r._id] : r.responseNotes || ""}
                    onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })}
                  />
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {r.status === "open" && <button className="btn small" onClick={() => update(r, { status: "in_progress" }, "Marked In Progress")}>Start</button>}
                    {r.status !== "resolved" && <button className="btn small green" onClick={() => update(r, { status: "resolved" }, "Request resolved")}>Resolve</button>}
                    {r.status !== "resolved" && !r.forwardedTo && (
                      <>
                        <button className="btn small gray" onClick={() => update(r, { forwardTo: "housekeeping" }, "Forwarded to Housekeeping")}>→ Housekeeping</button>
                        <button className="btn small primary" onClick={() => update(r, { forwardTo: "receptionist" }, "Forwarded to Reception")}>→ Reception</button>
                      </>
                    )}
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
