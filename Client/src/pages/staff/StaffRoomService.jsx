import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function StaffRoomService() {
  const [orders, setOrders] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ guestName: "", roomNumber: "", items: "", totalAmount: 2500 });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/staff/room-service").then((r) => setOrders(r.data.orders));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post("/staff/room-service", form);
      setForm({ guestName: "", roomNumber: "", items: "", totalAmount: 2500 });
      setShowAdd(false);
      setMsg({ type: "success", text: "Room service order received" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const setStatus = async (o, status) => {
    let issueNote = "";
    if (status === "issue") {
      issueNote = prompt("Describe the order issue (e.g. item out of stock / guest unavailable):");
      if (!issueNote) return;
    }
    try {
      await api.patch(`/staff/room-service/${o._id}`, { status, issueNote });
      setMsg({ type: "success", text: `Order for Room #${o.roomNumber} updated to ${status.replace("_", " ")}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Food &amp; Beverage Orders</div>
          <h2>Room Service Management</h2>
        </div>
        <button className="btn small" onClick={() => setShowAdd(!showAdd)}>{showAdd ? "Close" : "+ Receive New Order"}</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {showAdd && (
        <form className="box" onSubmit={create}>
          <h3>Receive Food &amp; Beverage Order</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Guest Name<input required value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Room #<input required placeholder="e.g. 204" value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Total (PKR)<input type="number" min="0" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} /></label>
          </div>
          <label>Order Items<input required placeholder="e.g. 2x Club Sandwich, 2x Kashmiri Chai" value={form.items} onChange={(e) => setForm({ ...form, items: e.target.value })} /></label>
          <button className="btn small">Log Order</button>
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room &amp; Guest</th><th>Order Items</th><th>Amount (PKR)</th><th>Status</th><th>Update Order</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id}>
                <td><b>Room #{o.roomNumber || "-"}</b><br /><span className="muted">{o.guestName}</span></td>
                <td>
                  <b>{o.items}</b>
                  {o.issueNote && <div style={{ color: "#9b3322", fontSize: 13 }}>Issue: {o.issueNote}</div>}
                </td>
                <td><b>PKR {o.totalAmount.toLocaleString()}</b></td>
                <td><span className={"tag " + (o.status === "delivered" ? "done" : o.status === "issue" ? "dirty" : "pending")}>{o.status.replace("_", " ")}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {o.status === "received" && <button className="btn small" onClick={() => setStatus(o, "preparing")}>Prepare</button>}
                    {o.status === "preparing" && <button className="btn small primary" onClick={() => setStatus(o, "on_the_way")}>On The Way</button>}
                    {o.status !== "delivered" && <button className="btn small green" onClick={() => setStatus(o, "delivered")}>Mark Delivered</button>}
                    {o.status !== "delivered" && <button className="btn small red" onClick={() => setStatus(o, "issue")}>Report Issue</button>}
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
