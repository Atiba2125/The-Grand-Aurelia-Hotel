import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function ReceptionRooms() {
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState("all");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/reception/rooms").then((r) => setRooms(r.data.rooms));
  useEffect(() => { load(); }, []);

  const reqMaintenance = async (r) => {
    const issue = prompt(`Enter maintenance issue for ${r.roomName}:`, "AC / Plumbing check needed");
    if (!issue) return;
    try {
      await api.post(`/reception/rooms/${r._id}/maintenance`, { issue });
      setMsg({ type: "success", text: `Maintenance requested for ${r.roomName}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const reqCleaning = async (r) => {
    const note = prompt(`Housekeeping note for ${r.roomName}:`, "Prepare room for upcoming arrival");
    if (!note) return;
    try {
      await api.post(`/reception/rooms/${r._id}/cleaning`, { note });
      setMsg({ type: "success", text: `Housekeeping notified for ${r.roomName}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const shown = rooms.filter((r) => {
    if (tab === "available") return r.available > 0 && r.cleaningStatus !== "maintenance";
    if (tab === "occupied") return r.occupied > 0 || r.cleaningStatus === "occupied";
    if (tab === "dirty") return r.cleaningStatus === "dirty" || r.cleaningStatus === "cleaning";
    if (tab === "maintenance") return r.cleaningStatus === "maintenance";
    return true;
  });

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Availability, Pricing &amp; Coordination</div>
          <h2>Room Management</h2>
        </div>
        <span className="tag active">{rooms.length} Room Categories</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        {[["all", "All Rooms"], ["available", "Available"], ["occupied", "Occupied"], ["dirty", "Needs Cleaning"], ["maintenance", "Maintenance"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room &amp; Branch</th><th>Category</th><th>Price (PKR)</th><th>Availability</th><th>Room Status</th><th>Housekeeping / Maintenance</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r._id}>
                <td><b>{r.roomName}</b><br /><span className="muted">{r.hotelId?.name}</span></td>
                <td><span className="tag">{r.roomType}</span></td>
                <td><b>PKR {r.pricePerNight.toLocaleString()}</b> / night</td>
                <td><span className="tag active">{r.available} free</span> <span className="muted">/ {r.totalRooms} total</span></td>
                <td><span className={"tag " + r.cleaningStatus}>{r.cleaningStatus}</span><br /><span className="muted">{r.housekeepingNote}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button className="btn small primary" onClick={() => reqCleaning(r)}>Request Cleaning</button>
                    <button className="btn small red" onClick={() => reqMaintenance(r)}>Request Maintenance</button>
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
