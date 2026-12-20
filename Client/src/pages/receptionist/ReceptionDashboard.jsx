import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";

export default function ReceptionDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/reception/overview").then((r) => setData(r.data));
  }, []);

  if (!data) return <p>Loading front desk dashboard...</p>;
  const s = data.stats;

  const kpis = [
    ["Total Bookings", s.totalBookings],
    ["Today's Check-ins", s.todayCheckIns],
    ["Today's Check-outs", s.todayCheckOuts],
    ["Available Rooms", s.availableRooms],
    ["Occupied Rooms", s.occupiedRooms],
    ["Pending Reservations", s.pendingReservations],
  ];

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">The Grand Aurelia Front Desk</div>
          <h2>Receptionist Dashboard</h2>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/receptionist/bookings" className="btn small">+ New Booking</Link>
          <Link to="/receptionist/checkin-checkout" className="btn small primary">Check-In / Check-Out</Link>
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
            <Link to="/receptionist/bookings" style={{ color: "var(--gold)", fontSize: 14 }}>View all →</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Ref</th><th>Customer</th><th>Room</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {(data.recentBookings || []).map((b) => (
                  <tr key={b._id}>
                    <td><Link to={`/bookings/${b._id}`} style={{ color: "var(--gold)", fontWeight: 600 }}>{b.bookingReference}</Link></td>
                    <td>{b.guestDetails?.name}</td>
                    <td>{b.roomId?.roomName}</td>
                    <td>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</td>
                    <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="box">
          <div className="row" style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>Today's Expected Arrivals</h3>
            <Link to="/receptionist/checkin-checkout" style={{ color: "var(--gold)", fontSize: 14 }}>Check-In →</Link>
          </div>
          {data.todayArrivals.length ? (
            <table>
              <thead><tr><th>Ref</th><th>Guest</th><th>Room</th><th>Status</th></tr></thead>
              <tbody>
                {data.todayArrivals.map((b) => (
                  <tr key={b._id}>
                    <td><b>{b.bookingReference}</b></td>
                    <td>{b.guestDetails?.name}<br /><span className="muted">{b.guestDetails?.phone}</span></td>
                    <td>{b.roomId?.roomName}</td>
                    <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No arrivals expected for today.</p>}
        </div>
      </div>
    </>
  );
}
