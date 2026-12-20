import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";

export default function CustomerPayments() {
  const [bookings, setBookings] = useState([]);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/bookings/my-bookings").then((r) => setBookings(r.data.bookings));
  useEffect(() => { load(); }, []);

  const payOnline = async (b) => {
    if (!confirm(`Confirm online payment of PKR ${(b.finalBill || b.totalAmount).toLocaleString()} for ${b.bookingReference}?`)) return;
    try {
      await api.post(`/bookings/${b._id}/pay-online`);
      setMsg({ type: "success", text: `Payment successful for ${b.bookingReference}!` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const totalPaid = bookings.filter((b) => b.paymentStatus === "paid").reduce((s, b) => s + (b.finalBill || b.totalAmount), 0);
  const totalPending = bookings.filter((b) => b.paymentStatus === "pending" && b.bookingStatus !== "cancelled").reduce((s, b) => s + (b.finalBill || b.totalAmount), 0);
  const totalRefunded = bookings.filter((b) => b.paymentStatus === "refunded").reduce((s, b) => s + (b.finalBill || b.totalAmount), 0);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Online Payment, History &amp; Refunds</div>
          <h2>Payments &amp; Invoices</h2>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi"><span>Total Paid</span><b>PKR {totalPaid.toLocaleString()}</b></div>
        <div className="kpi"><span>Pending Balance</span><b>PKR {totalPending.toLocaleString()}</b></div>
        <div className="kpi"><span>Refunded</span><b>PKR {totalRefunded.toLocaleString()}</b></div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Ref</th><th>Stay</th><th>Amount (PKR)</th><th>Method</th><th>Payment Status</th><th>Refund Status</th><th>Actions</th></tr></thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id}>
                <td><b>{b.bookingReference}</b></td>
                <td>{b.hotelId?.name}<br /><span className="muted">{b.roomId?.roomName}</span></td>
                <td><b>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</b></td>
                <td><span className="tag">{b.paymentMethod === "online" ? "Online" : "Cash"}</span></td>
                <td><span className={"tag " + b.paymentStatus}>{b.paymentStatus}</span></td>
                <td><span className={"tag " + (b.refundStatus === "requested" ? "pending" : b.refundStatus === "approved" ? "approved" : "")}>{b.refundStatus || "none"}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {b.paymentStatus === "pending" && b.bookingStatus !== "cancelled" && (
                      <button className="btn small green" onClick={() => payOnline(b)}>Pay Online</button>
                    )}
                    <Link to={`/bookings/${b._id}`} className="btn small gray">Download Invoice</Link>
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
