import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";

export default function StaffDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/staff/overview").then((r) => setData(r.data));
  }, []);

  if (!data) return <p>Loading staff dashboard...</p>;
  const s = data.stats;

  const kpis = [
    ["Total Assigned Tasks", s.totalTasks],
    ["Pending Tasks", s.pendingTasks],
    ["In-Progress Tasks", s.inProgressTasks],
    ["Completed Tasks", s.completedTasks],
    ["New Guest Requests", s.newGuestRequests],
    ["Urgent Tasks", s.urgentTasks],
  ];

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">The Grand Aurelia Staff Operations</div>
          <h2>Staff Dashboard</h2>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/staff/attendance" className="btn small">Shift &amp; Attendance</Link>
          <Link to="/staff/room-service" className="btn small primary">Room Service ({s.activeOrders})</Link>
        </div>
      </div>

      <div className="box row" style={{ borderLeft: "4px solid var(--gold)", marginBottom: 24 }}>
        <div>
          <div className="section-subtitle" style={{ marginBottom: 4 }}>Today's Shift Details</div>
          <b>Department:</b> {data.shift.department} &nbsp;|&nbsp;
          <b>Assigned Shift:</b> {data.shift.shift} Shift &nbsp;|&nbsp;
          <b>Duty Status:</b>{" "}
          <span className={"tag " + (data.shift.attendance?.status === "checked_in" ? "active" : data.shift.attendance?.status === "checked_out" ? "done" : "pending")}>
            {data.shift.attendance ? data.shift.attendance.status.replace("_", " ") : "Not Checked In"}
          </span>
        </div>
        <Link to="/staff/attendance" className="btn small gray">Check-In / Out →</Link>
      </div>

      <div className="kpi-grid">
        {kpis.map(([label, val]) => (
          <div className="kpi" key={label}>
            <span>{label}</span>
            <b>{val}</b>
          </div>
        ))}
      </div>

      <div className="adm-split">
        <div className="box">
          <div className="row" style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>Urgent Tasks</h3>
            <Link to="/staff/tasks" style={{ color: "var(--gold)", fontSize: 14 }}>All Tasks →</Link>
          </div>
          {data.urgentTasks.length ? (
            <table>
              <thead><tr><th>Task</th><th>Room</th><th>Status</th></tr></thead>
              <tbody>
                {data.urgentTasks.map((t) => (
                  <tr key={t._id}>
                    <td><b>{t.title}</b><br /><span className="muted">{t.description}</span></td>
                    <td>{t.roomId ? `#${t.roomId.roomNumber || "-"} ${t.roomId.roomName}` : "General"}</td>
                    <td><span className={"tag " + t.status}>{t.status.replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No urgent tasks right now.</p>}
        </div>

        <div className="box">
          <div className="row" style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>New Guest Requests</h3>
            <Link to="/staff/guest-requests" style={{ color: "var(--gold)", fontSize: 14 }}>Handle →</Link>
          </div>
          {data.newRequests.length ? (
            <table>
              <thead><tr><th>Room</th><th>Request</th><th>Status</th></tr></thead>
              <tbody>
                {data.newRequests.map((r) => (
                  <tr key={r._id}>
                    <td><b>{r.roomNumber ? `Room #${r.roomNumber}` : "-"}</b></td>
                    <td><b>{r.subject}</b><br /><span className="muted">{r.message}</span></td>
                    <td><span className="tag pending">{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No open guest requests.</p>}
        </div>
      </div>
    </>
  );
}
