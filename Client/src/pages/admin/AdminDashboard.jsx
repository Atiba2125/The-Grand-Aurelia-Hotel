import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/admin/overview").then((r) => setData(r.data));
  }, []);

  if (!data) return <p>Loading dashboard...</p>;
  const s = data.stats;
  const maxRev = Math.max(1, ...(data.revenueAnalytics || []).map((d) => d.revenue));

  const kpis = [
    ["Total Customers", s.customers],
    ["Total Employees", s.employees],
    ["Total Rooms", s.totalRooms],
    ["Total Bookings", s.totalBookings],
    ["Today's Check-ins", s.todayCheckIns],
    ["Today's Check-outs", s.todayCheckOuts],
    ["Available Rooms", s.availableRooms],
    ["Occupied Rooms", s.occupiedRooms],
    ["Total Revenue", `PKR ${s.totalRevenue.toLocaleString()}`],
    ["Pending Payments", `PKR ${s.pendingPayments.toLocaleString()}`],
  ];

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">The Grand Aurelia Hotel</div>
          <h2>Admin Dashboard</h2>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/admin/bookings" className="btn small">+ New Booking</Link>
          <Link to="/admin/rooms" className="btn small primary">Manage Rooms</Link>
          <Link to="/admin/reports" className="btn small gray">Analytics</Link>
        </div>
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
            <h3 style={{ margin: 0 }}>Recent Bookings</h3>
            <Link to="/admin/bookings" style={{ color: "var(--gold)", fontSize: 14 }}>View all →</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Ref</th><th>Guest</th><th>Room</th><th>Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.recentBookings.map((b) => (
                  <tr key={b._id}>
                    <td><Link to={`/bookings/${b._id}`} style={{ color: "var(--gold)", fontWeight: 600 }}>{b.bookingReference}</Link></td>
                    <td>{b.guestDetails?.name || b.userId?.name}</td>
                    <td>{b.roomId?.roomName}<br /><span className="muted">{b.hotelId?.name}</span></td>
                    <td>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</td>
                    <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="box">
            <div className="row" style={{ marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Revenue Analytics (7 Days)</h3>
              <Link to="/admin/finance" style={{ color: "var(--gold)", fontSize: 14 }}>Finance →</Link>
            </div>
            {(data.revenueAnalytics || []).map((d) => (
              <div className="bar-row" key={d.date}>
                <span style={{ width: 85 }}>{d.date}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.revenue / maxRev) * 100}%` }} /></div>
                <b style={{ width: 95, textAlign: "right" }}>PKR {d.revenue.toLocaleString()}</b>
              </div>
            ))}
          </div>

          <div className="box">
            <div className="row" style={{ marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>Recent Activities</h3>
              <Link to="/admin/logs" style={{ color: "var(--gold)", fontSize: 14 }}>All Logs →</Link>
            </div>
            {data.recentActivities.slice(0, 5).map((a) => (
              <div className="act-item" key={a._id}>
                <div><b>{a.actorName}</b> — {a.action} <span className="tag" style={{ marginLeft: 6 }}>{a.actorRole}</span></div>
                <div className="muted">{a.details}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
