import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";

export default function AdminFinance() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState("");

  const load = () => api.get("/admin/finance").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const updatePayment = async (id, body, label) => {
    try {
      await api.patch(`/admin/bookings/${id}`, body);
      setMsg(label);
      load();
    } catch (err) { setMsg(errMsg(err)); }
  };

  const exportCSV = () => {
    const rows = [["Reference", "Guest", "Hotel", "Method", "Status", "Refund", "Amount (PKR)"]];
    data.transactions.forEach((t) => rows.push([t.bookingReference, t.guestDetails?.name || "", t.hotelId?.name || "", t.paymentMethod, t.paymentStatus, t.refundStatus || "none", t.finalBill || t.totalAmount]));
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "grand-aurelia-payments.csv";
    a.click();
  };

  if (!data) return <p>Loading finance...</p>;
  const s = data.summary;
  const maxDaily = Math.max(1, ...(data.dailyRevenue || []).map((d) => d.revenue));
  const maxMonthly = Math.max(1, ...(data.monthlyRevenue || []).map((m) => m.revenue));

  const shown = filter === "all"
    ? data.transactions
    : filter === "online"
      ? data.transactions.filter((t) => t.paymentMethod === "online")
      : filter === "cash"
        ? data.transactions.filter((t) => t.paymentMethod !== "online")
        : filter === "pending"
          ? data.transactions.filter((t) => t.paymentStatus === "pending")
          : data.transactions.filter((t) => t.refundStatus !== "none" || t.paymentStatus === "refunded");

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Revenue, Refunds &amp; Invoices (PKR)</div>
          <h2>Payments &amp; Finance</h2>
        </div>
        <button className="btn small primary" onClick={exportCSV}>Export Payment Report</button>
      </div>

      <div className="kpi-grid">
        <div className="kpi"><span>Total Revenue</span><b>PKR {s.totalRevenue.toLocaleString()}</b></div>
        <div className="kpi"><span>Online Payments</span><b>PKR {s.onlinePayments.toLocaleString()}</b></div>
        <div className="kpi"><span>Cash Payments</span><b>PKR {s.cashPayments.toLocaleString()}</b></div>
        <div className="kpi"><span>Pending Payments</span><b>PKR {s.pendingPayments.toLocaleString()}</b></div>
        <div className="kpi"><span>Refunded</span><b>PKR {s.refundedAmount.toLocaleString()}</b></div>
      </div>

      <div className="adm-split" style={{ marginBottom: 24 }}>
        <div className="box">
          <h3>Daily Revenue Report</h3>
          {(data.dailyRevenue || []).map((d) => (
            <div className="bar-row" key={d.date}>
              <span style={{ width: 90 }}>{d.date}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.revenue / maxDaily) * 100}%` }} /></div>
              <b style={{ width: 95, textAlign: "right" }}>PKR {d.revenue.toLocaleString()}</b>
            </div>
          ))}
        </div>
        <div className="box">
          <h3>Monthly Revenue Report</h3>
          {(data.monthlyRevenue || []).map((m) => (
            <div className="bar-row" key={m.month}>
              <span style={{ width: 80 }}>{m.month}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(m.revenue / maxMonthly) * 100}%` }} /></div>
              <b style={{ width: 95, textAlign: "right" }}>PKR {m.revenue.toLocaleString()}</b>
            </div>
          ))}
        </div>
      </div>

      {msg && <div className="success">{msg}</div>}

      <div className="tabs">
        {[["all", "All Payments"], ["online", "Online"], ["cash", "Cash"], ["pending", "Pending"], ["refunds", "Refunds"]].map(([k, label]) => (
          <button key={k} className={"tab " + (filter === k ? "active" : "")} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Ref</th><th>Guest &amp; Hotel</th><th>Method</th><th>Amount (PKR)</th><th>Status</th><th>Refund</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t._id}>
                <td><b>{t.bookingReference}</b></td>
                <td>{t.guestDetails?.name}<br /><span className="muted">{t.hotelId?.name}</span></td>
                <td><span className="tag">{t.paymentMethod === "online" ? "Online" : "Cash"}</span></td>
                <td><b>PKR {(t.finalBill || t.totalAmount).toLocaleString()}</b></td>
                <td><span className={"tag " + t.paymentStatus}>{t.paymentStatus}</span></td>
                <td><span className={"tag " + (t.refundStatus === "requested" ? "pending" : t.refundStatus === "approved" ? "approved" : "")}>{t.refundStatus || "none"}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <Link to={`/bookings/${t._id}`} className="btn small gray">Invoice</Link>
                    {t.paymentStatus === "pending" && <button className="btn small green" onClick={() => updatePayment(t._id, { paymentStatus: "paid" }, "Marked as Paid")}>Mark Paid</button>}
                    {t.paymentStatus === "paid" && <button className="btn small red" onClick={() => updatePayment(t._id, { refundStatus: "approved", paymentStatus: "refunded" }, "Refund issued")}>Refund</button>}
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
