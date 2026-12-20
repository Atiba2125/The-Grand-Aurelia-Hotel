import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";
import { today } from "../../components/hotel/SearchBar";

export default function StaffAttendance() {
  const [data, setData] = useState(null);
  const [leave, setLeave] = useState({ fromDate: today(2), toDate: today(3), reason: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/staff/attendance").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const checkIn = async () => {
    try {
      await api.post("/staff/attendance/checkin");
      setMsg({ type: "success", text: "Checked in for duty!" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const checkOut = async () => {
    try {
      const res = await api.post("/staff/attendance/checkout");
      setMsg({ type: "success", text: `Checked out! Working hours logged: ${res.data.record.workingHours} hrs` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const submitLeave = async (e) => {
    e.preventDefault();
    try {
      await api.post("/staff/leaves", leave);
      setLeave({ fromDate: today(2), toDate: today(3), reason: "" });
      setMsg({ type: "success", text: "Leave request submitted for Admin approval" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  if (!data) return <p>Loading attendance...</p>;
  const tr = data.todayRecord;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Duty Check-In/Out, Hours &amp; Leaves</div>
          <h2>Shift &amp; Attendance</h2>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {!tr && <button className="btn small green" onClick={checkIn}>Check-In for Duty</button>}
          {tr && tr.status === "checked_in" && <button className="btn small red" onClick={checkOut}>Check-Out After Duty</button>}
          {tr && tr.status === "checked_out" && <span className="tag done">Today's Shift Completed ({tr.workingHours} hrs)</span>}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi"><span>Assigned Shift</span><b>{data.shift}</b></div>
        <div className="kpi"><span>Department</span><b>{data.department}</b></div>
        <div className="kpi"><span>Total Working Hours</span><b>{data.totalHours}h</b></div>
        <div className="kpi"><span>Days Logged</span><b>{data.history.length}</b></div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="adm-split">
        <div className="box">
          <h3>Attendance History</h3>
          <table>
            <thead><tr><th>Date</th><th>Shift</th><th>Check-In</th><th>Check-Out</th><th>Hours</th></tr></thead>
            <tbody>
              {data.history.map((a) => (
                <tr key={a._id}>
                  <td><b>{a.date}</b></td>
                  <td>{a.shift}</td>
                  <td>{a.checkInTime ? new Date(a.checkInTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"}</td>
                  <td>{a.checkOutTime ? new Date(a.checkOutTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : <span className="tag active">On Duty</span>}</td>
                  <td><b>{a.workingHours ? `${a.workingHours}h` : "-"}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <form className="box" onSubmit={submitLeave}>
            <h3>Submit Leave Request</h3>
            <div className="row">
              <label style={{ flex: 1 }}>From Date<input type="date" required value={leave.fromDate} onChange={(e) => setLeave({ ...leave, fromDate: e.target.value })} /></label>
              <label style={{ flex: 1 }}>To Date<input type="date" required value={leave.toDate} onChange={(e) => setLeave({ ...leave, toDate: e.target.value })} /></label>
            </div>
            <label>Reason<textarea rows="2" required placeholder="Reason for leave..." value={leave.reason} onChange={(e) => setLeave({ ...leave, reason: e.target.value })} /></label>
            <button className="btn small">Submit Leave Request</button>
          </form>

          <div className="box">
            <h3>My Leave Requests</h3>
            {data.leaves.map((l) => (
              <div className="act-item row" key={l._id}>
                <div><b>{new Date(l.fromDate).toLocaleDateString()} → {new Date(l.toDate).toLocaleDateString()}</b><div className="muted">{l.reason}</div></div>
                <span className={"tag " + l.status}>{l.status}</span>
              </div>
            ))}
            {!data.leaves.length && <p className="muted">No leave requests submitted.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
