import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const STATUSES = ["clean", "dirty", "cleaning", "occupied", "maintenance"];

export default function HKRooms() {
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState("all");
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/hk/rooms").then((r) => setRooms(r.data.rooms));
  useEffect(() => { load(); }, []);

  const updateRoom = async (r, cleaningStatus) => {
    try {
      const housekeepingNote = notes[r._id] !== undefined ? notes[r._id] : r.housekeepingNote;
      await api.patch(`/hk/rooms/${r._id}`, { cleaningStatus, housekeepingNote });
      setMsg({ type: "success", text: `Room #${r.roomNumber || r.roomName} updated to ${cleaningStatus}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const shown = rooms.filter((r) => {
    if (tab === "needs_cleaning") return ["dirty", "cleaning"].includes(r.cleaningStatus);
    if (tab === "occupied") return r.cleaningStatus === "occupied";
    if (tab === "vacant") return r.cleaningStatus !== "occupied";
    if (tab === "clean") return r.cleaningStatus === "clean";
    return true;
  });

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Assigned Rooms, Occupancy &amp; Status</div>
          <h2>Room Management</h2>
        </div>
        <span className="tag active">{rooms.length} Assigned Rooms</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        {[["all", "All Rooms"], ["needs_cleaning", "Requiring Cleaning"], ["occupied", "Occupied"], ["vacant", "Vacant"], ["clean", "Clean"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room # &amp; Name</th><th>Category</th><th>Occupancy</th><th>Cleaning Status</th><th>Note</th><th>Update Status</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r._id}>
                <td><b>Room #{r.roomNumber || "-"}</b> — {r.roomName}<br /><span className="muted">{r.hotelId?.name}</span></td>
                <td><span className="tag">{r.roomType}</span></td>
                <td><span className={"tag " + (r.cleaningStatus === "occupied" ? "occupied" : "active")}>{r.cleaningStatus === "occupied" ? "Occupied" : "Vacant"}</span></td>
                <td><span className={"tag " + r.cleaningStatus}>{r.cleaningStatus}</span></td>
                <td style={{ minWidth: 180 }}>
                  <input
                    placeholder="Cleaning note..."
                    value={notes[r._id] !== undefined ? notes[r._id] : r.housekeepingNote || ""}
                    onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })}
                  />
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {STATUSES.map((s) => (
                      <button key={s} className={"btn small " + (r.cleaningStatus === s ? "primary" : "gray")} onClick={() => updateRoom(r, s)}>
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
    </>
  );
}
