import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import api, { errMsg } from "../../services/api";
import { downloadBookingPdf } from "../../utils/downloadPdf";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState("all");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/bookings/my-bookings").then((r) => setBookings(r.data.bookings));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!confirm("Cancel this booking according to hotel policy? (Free refund if 48+ hours before check-in)")) return;
    try {
      await api.patch(`/bookings/${id}/cancel`);
      setMsg({ type: "success", text: "Booking cancelled successfully" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const shown = bookings.filter((b) => {
    if (tab === "current") return b.bookingStatus === "checked_in";
    if (tab === "upcoming") return ["pending", "confirmed"].includes(b.bookingStatus);
    if (tab === "previous") return b.bookingStatus === "completed";
    if (tab === "cancelled") return ["cancelled", "expired"].includes(b.bookingStatus);
    return true;
  });

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Track Reservations &amp; Status</div>
          <h2>My Bookings</h2>
        </div>
        <Link to="/hotels" className="btn small">+ Book Another Room</Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi"><span>Current Stays</span><b>{bookings.filter((b) => b.bookingStatus === "checked_in").length}</b></div>
        <div className="kpi"><span>Upcoming Bookings</span><b>{bookings.filter((b) => ["pending", "confirmed"].includes(b.bookingStatus)).length}</b></div>
        <div className="kpi"><span>Previous Stays</span><b>{bookings.filter((b) => b.bookingStatus === "completed").length}</b></div>
        <div className="kpi"><span>Cancelled</span><b>{bookings.filter((b) => b.bookingStatus === "cancelled").length}</b></div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        {[["all", "All"], ["current", "Current"], ["upcoming", "Upcoming"], ["previous", "Previous"], ["cancelled", "Cancelled"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      {shown.map((b) => (
        <div className="box row" key={b._id}>
          <div>
            <h3>{b.hotelId?.name} <span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></h3>
            <p><b>{b.roomId?.roomName}</b> × {b.roomsBooked} {b.assignedRoomNumber && `(Room #${b.assignedRoomNumber})`} • {b.guests} guest(s)</p>
            <p>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()} ({b.totalNights} nights)</p>
            <p className="muted">
              Ref: <b>{b.bookingReference}</b> | Payment: <span className={"tag " + b.paymentStatus}>{b.paymentStatus}</span>
              {b.couponCode && ` | Coupon: ${b.couponCode}`}
            </p>
          </div>
          <div className="center">
            <p className="price">PKR {(b.finalBill || b.totalAmount).toLocaleString()}</p>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
              <button className="btn small icon-btn" onClick={() => downloadBookingPdf(b)}><Download size={13} /> PDF</button>
              <Link className="btn small gray" to={`/bookings/${b._id}`}>Invoice</Link>
              {["pending", "confirmed"].includes(b.bookingStatus) && <button className="btn small red" onClick={() => cancel(b._id)}>Cancel</button>}
              {b.bookingStatus === "completed" && <Link className="btn small primary" to="/my-bookings/reviews">Write Review</Link>}
            </div>
          </div>
        </div>
      ))}
      {!shown.length && <p className="muted">No bookings in this tab.</p>}
    </>
  );
}
