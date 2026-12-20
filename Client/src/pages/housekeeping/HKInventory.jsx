import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function HKInventory() {
  const [data, setData] = useState(null);
  const [reqForm, setReqForm] = useState({ supplyId: "", itemName: "", quantity: 10, note: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/hk/inventory").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const reportLow = async (s) => {
    try {
      await api.patch(`/hk/inventory/${s._id}/low-stock`);
      setMsg({ type: "success", text: `Low-stock alert reported for ${s.name}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const requestSupply = async (e) => {
    e.preventDefault();
    try {
      await api.post("/hk/inventory/requests", reqForm);
      setReqForm({ supplyId: "", itemName: "", quantity: 10, note: "" });
      setMsg({ type: "success", text: "Supply restock request submitted" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  if (!data) return <p>Loading inventory...</p>;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Cleaning Supplies &amp; Restock Requests</div>
          <h2>Inventory Management</h2>
        </div>
        <span className="tag dirty">{data.supplies.filter((s) => s.quantity <= s.minThreshold).length} Low-Stock Items</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="box">
        <h3>Available Cleaning Supplies</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Supply Item</th><th>Category</th><th>Available Stock</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {data.supplies.map((s) => {
                const isLow = s.quantity <= s.minThreshold;
                return (
                  <tr key={s._id}>
                    <td><b>{s.name}</b></td>
                    <td><span className="tag">{s.category}</span></td>
                    <td><b>{s.quantity} {s.unit}</b> <span className="muted">(min: {s.minThreshold})</span></td>
                    <td><span className={"tag " + (isLow ? "dirty" : "active")}>{isLow ? "Low Stock" : "In Stock"}</span></td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {isLow && !s.lowStockReported && <button className="btn small red" onClick={() => reportLow(s)}>Report Low Stock</button>}
                        {s.lowStockReported && <span className="tag pending">Alert Sent</span>}
                        <button className="btn small primary" onClick={() => setReqForm({ supplyId: s._id, itemName: s.name, quantity: 15, note: "Restock needed" })}>Request More</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-split">
        <form className="box" onSubmit={requestSupply}>
          <h3>Request Additional Cleaning Supplies</h3>
          <label>Supply Item Name<input required value={reqForm.itemName} onChange={(e) => setReqForm({ ...reqForm, itemName: e.target.value })} placeholder="e.g. Organic Shampoo Kits / Bleach" /></label>
          <div className="row">
            <label style={{ flex: 1 }}>Quantity<input type="number" min="1" required value={reqForm.quantity} onChange={(e) => setReqForm({ ...reqForm, quantity: e.target.value })} /></label>
            <label style={{ flex: 2 }}>Note<input value={reqForm.note} onChange={(e) => setReqForm({ ...reqForm, note: e.target.value })} placeholder="Floor / urgency note" /></label>
          </div>
          <button className="btn small">Submit Supply Request</button>
        </form>

        <div className="box">
          <h3>Track Supply Requests</h3>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Status</th></tr></thead>
            <tbody>
              {data.requests.map((r) => (
                <tr key={r._id}>
                  <td><b>{r.itemName}</b><br /><span className="muted">{r.note}</span></td>
                  <td>{r.quantity}</td>
                  <td><span className={"tag " + (r.status === "delivered" ? "done" : r.status === "approved" ? "approved" : "pending")}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
