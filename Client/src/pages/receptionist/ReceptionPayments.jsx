import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";

export default function ReceptionPayments() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/reception/payments").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const settle = async (id, paymentMethod, label) => {
    try {
      await api.patch(`/reception/payments/${id}`, { paymentMethod, paymentStatus: "paid" });
      setMsg({ type: "success", text: label });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const askRefund = async (id, ref) => {
    if (!confirm(`Submit refund request for ${ref} to Admin for approval?`)) return;
    try {
      await api.post(`/reception/payments/${id}/request-refund`);
      setMsg({ type: "success", text: `Refund request for ${ref} sent to Admin for approval` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  if (!data) return <p>Loading billing...</p>;
  const s = data.summary;

  const shown = filter === "all"
    ? data.bookings
    : filter === "outstanding"
      ? data.bookings.filter((b) => b.paymentStatus === "pending" && b.bookingStatus !== "cancelled")
      : filter === "cash"
        ? data.bookings.filter((b) => b.paymentMethod !== "online")
        : filter === "online"
          ? data.bookings.filter((b) => b.paymentMethod === "online")
          : data.bookings.filter((b) => b.refundStatus && b.refundStatus !== "none");

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Invoices, Balances &amp; Refund Requests (PKR)</div>
          <h2>Payments &amp; Billing</h2>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi"><span>Cash Received</span><b>PKR {s.cashReceived.toLocaleString()}</b></div>
        <div className="kpi"><span>Online Recorded</span><b>PKR {s.onlineRecorded.toLocaleString()}</b></div>
        <div className="kpi"><span>Outstanding Balances</span><b>PKR {s.outstandingBalance.toLocaleString()}</b></div>
        <div className="kpi"><span>Pending Refund Requests</span><b>{s.refundRequests}</b></div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        {[["all", "All Bills"], ["outstanding", "Outstanding Balances"], ["cash", "Cash"], ["online", "Online"], ["refunds", "Refund Requests"]].map(([k, label]) => (
          <button key={k} className={"tab " + (filter === k ? "active" : "")} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Ref</th><th>Customer</th><th>Final Bill (PKR)</th><th>Method</th><th>Payment Status</th><th>Refund Status</th><th>Actions</th></tr></thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b._id}>
                <td><b>{b.bookingReference}</b></td>
                <td>{b.guestDetails?.name}<br /><span className="muted">{b.hotelId?.name}</span></td>
                <td><b>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</b></td>
                <td><span className="tag">{b.paymentMethod === "online" ? "Online" : "Cash"}</span></td>
                <td><span className={"tag " + b.paymentStatus}>{b.paymentStatus}</span></td>
                <td><span className={"tag " + (b.refundStatus === "requested" ? "pending" : b.refundStatus === "approved" ? "approved" : "")}>{b.refundStatus || "none"}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <Link to={`/bookings/${b._id}`} className="btn small gray">Invoice</Link>
                    {b.paymentStatus === "pending" && b.bookingStatus !== "cancelled" && (
                      <>
                        <button className="btn small green" onClick={() => settle(b._id, "cash_on_arrival", `Cash payment received (${b.bookingReference})`)}>Receive Cash</button>
                        <button className="btn small primary" onClick={() => settle(b._id, "online", `Online payment recorded (${b.bookingReference})`)}>Record Online</button>
                      </>
                    )}
                    {b.paymentStatus === "paid" && (!b.refundStatus || b.refundStatus === "none") && (
                      <button className="btn small red" onClick={() => askRefund(b._id, b.bookingReference)}>Request Refund</button>
                    )}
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
