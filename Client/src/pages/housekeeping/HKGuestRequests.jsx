import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function HKGuestRequests() {
  const [requests, setRequests] = useState([]);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/hk/guest-requests").then((r) => setRequests(r.data.requests));
  useEffect(() => { load(); }, []);

  const update = async (id, body, text) => {
    try {
      await api.patch(`/hk/guest-requests/${id}`, body);
      setMsg({ type: "success", text });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Cleaning, Towels, Toiletries &amp; Forwarding</div>
          <h2>Guest Requests</h2>
        </div>
        <span className="tag active">{requests.filter((r) => r.status !== "resolved").length} Open Requests</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room &amp; Guest</th><th>Request</th><th>Status</th><th>Actions / Forward</th></tr></thead>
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
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {r.status === "open" && <button className="btn small" onClick={() => update(r._id, { status: "in_progress" }, "Marked In Progress")}>Start</button>}
                    {r.status !== "resolved" && <button className="btn small green" onClick={() => update(r._id, { status: "resolved" }, "Request completed")}>Complete</button>}
                    {r.status !== "resolved" && !r.forwardedTo && (
                      <>
                        <button className="btn small gray" onClick={() => update(r._id, { forwardTo: "receptionist" }, "Forwarded to Reception")}>→ Reception</button>
                        <button className="btn small primary" onClick={() => update(r._id, { forwardTo: "staff" }, "Forwarded to Staff / Maintenance")}>→ Staff</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!requests.length && <p className="muted" style={{ marginTop: 12 }}>No guest requests right now.</p>}
      </div>
    </>
  );
}
