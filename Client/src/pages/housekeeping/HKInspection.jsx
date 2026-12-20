import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const CHECKLIST = [
  ["bedding", "Fresh bed linens, pillows & duvet arranged"],
  ["bathroom", "Bathroom sanitized, mirrors & glass spotless"],
  ["floors", "Floors vacuumed, mopped & dust-free"],
  ["amenities", "Towels, toiletries, minibar & water restocked"],
  ["odor", "Fresh room fragrance & AC/lights working"],
];

export default function HKInspection() {
  const [rooms, setRooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [checklist, setChecklist] = useState({});
  const [remarks, setRemarks] = useState("");
  const [damagedItems, setDamagedItems] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/hk/rooms").then((r) => setRooms(r.data.rooms));
  useEffect(() => { load(); }, []);

  const openInspect = (r) => {
    setSelected(r);
    setChecklist(r.inspectionChecklist || { bedding: true, bathroom: true, floors: true, amenities: true, odor: true });
    setRemarks(r.inspectionRemarks || "");
    setDamagedItems(r.damagedItems || "");
  };

  const submit = async (result) => {
    try {
      await api.patch(`/hk/rooms/${selected._id}/inspect`, { result, checklist, remarks, damagedItems });
      setMsg({
        type: "success",
        text: result === "approved"
          ? `Room #${selected.roomNumber || selected.roomName} PASSED inspection!`
          : `Room #${selected.roomNumber || selected.roomName} FAILED inspection — sent for re-cleaning.`,
      });
      setSelected(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Quality Checklist &amp; Damage Reporting</div>
          <h2>Room Inspection</h2>
        </div>
        <span className="tag pending">{rooms.filter((r) => r.inspectionStatus === "pending").length} Waiting Inspection</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {selected && (
        <div className="box" style={{ borderLeft: "4px solid var(--gold)" }}>
          <div className="row">
            <h3>Inspecting Room #{selected.roomNumber || "-"} — {selected.roomName}</h3>
            <button className="btn small gray" onClick={() => setSelected(null)}>Close</button>
          </div>

          <h4 style={{ marginTop: 10 }}>Cleaning Checklist</h4>
          <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
            {CHECKLIST.map(([key, label]) => (
              <label key={key} className="chk">
                <input type="checkbox" checked={Boolean(checklist[key])} onChange={(e) => setChecklist({ ...checklist, [key]: e.target.checked })} />
                {label}
              </label>
            ))}
          </div>

          <div className="row">
            <label style={{ flex: 1 }}>Inspection Remarks<textarea rows="2" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add inspection remarks..." /></label>
            <label style={{ flex: 1 }}>Report Damaged Items (auto-creates Maintenance ticket)<textarea rows="2" value={damagedItems} onChange={(e) => setDamagedItems(e.target.value)} placeholder="e.g. Cracked lamp shade / broken chair (leave empty if none)" /></label>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
            <button className="btn small green" onClick={() => submit("approved")}>Mark as Passed (Ready)</button>
            <button className="btn small red" onClick={() => submit("needs_reclean")}>Mark as Failed (Send for Re-Cleaning)</button>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room</th><th>Cleaning Status</th><th>Inspection Status</th><th>Remarks / Damaged Items</th><th>Action</th></tr></thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r._id}>
                <td><b>Room #{r.roomNumber || "-"}</b> — {r.roomName}<br /><span className="muted">{r.hotelId?.name}</span></td>
                <td><span className={"tag " + r.cleaningStatus}>{r.cleaningStatus}</span></td>
                <td><span className={"tag " + (r.inspectionStatus === "approved" ? "approved" : r.inspectionStatus === "needs_reclean" ? "dirty" : "pending")}>{r.inspectionStatus === "approved" ? "Passed" : r.inspectionStatus === "needs_reclean" ? "Failed" : "Waiting"}</span></td>
                <td className="muted">
                  {r.inspectionRemarks || "-"}
                  {r.damagedItems && <div style={{ color: "#9b3322" }}>Damaged: {r.damagedItems}</div>}
                </td>
                <td><button className="btn small primary" onClick={() => openInspect(r)}>Inspect Room</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
