import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";
import Stars from "../../components/common/Stars";
import ImageUpload from "../../components/common/ImageUpload";

const empty = { name: "", description: "", address: "", city: "", country: "", starRating: 4, images: [], amenities: "", policies: "", status: "approved" };

export default function AdminHotels() {
  const [hotels, setHotels] = useState([]);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/hotels").then((r) => setHotels(r.data.hotels));
  useEffect(() => { load(); }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/admin/hotels/${editId}`, form);
      else await api.post("/admin/hotels", form);
      setMsg({ type: "success", text: editId ? "Hotel updated" : "Hotel added" });
      setForm(null);
      setEditId(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const setStatus = async (id, action) => {
    await api.patch(`/admin/hotels/${id}/${action}`);
    setMsg({ type: "success", text: `Hotel status updated (${action})` });
    load();
  };

  const remove = async (h) => {
    if (!confirm(`Delete "${h.name}" and all its rooms?`)) return;
    await api.delete(`/hotels/${h._id}`);
    setMsg({ type: "success", text: "Hotel deleted" });
    load();
  };

  const openEdit = (h) => {
    setEditId(h._id);
    setForm({
      name: h.name, description: h.description || "", address: h.address || "",
      city: h.city, country: h.country, starRating: h.starRating || 4,
      images: h.images || [], amenities: (h.amenities || []).join(", "),
      policies: h.policies || "", status: h.status,
    });
  };

  const shown = filter === "all" ? hotels : hotels.filter((h) => h.status === filter);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Properties &amp; Approvals</div>
          <h2>Hotel Management</h2>
        </div>
        <button className="btn small" onClick={() => { setForm(empty); setEditId(null); }}>+ Add New Hotel</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {form && (
        <form className="box" onSubmit={save}>
          <h3>{editId ? "Edit Hotel Details" : "Add New Hotel"}</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Hotel Name<input name="name" required value={form.name} onChange={change} /></label>
            <label style={{ flex: 1 }}>Star Rating<input name="starRating" type="number" min="1" max="5" value={form.starRating} onChange={change} /></label>
            <label style={{ flex: 1 }}>Listing Status
              <select name="status" value={form.status} onChange={change}>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>
              </select>
            </label>
          </div>
          <div className="row">
            <label style={{ flex: 2 }}>Address / Location<input name="address" value={form.address} onChange={change} placeholder="Street / Area" /></label>
            <label style={{ flex: 1 }}>City<input name="city" required value={form.city} onChange={change} /></label>
            <label style={{ flex: 1 }}>Country<input name="country" required value={form.country} onChange={change} /></label>
          </div>
          <label>Description<textarea name="description" rows="2" value={form.description} onChange={change} /></label>
          <ImageUpload label="Hotel Images" value={form.images} onChange={(imgs) => setForm({ ...form, images: imgs })} multiple />
          <label>Hotel Facilities (comma-separated)<input name="amenities" value={form.amenities} onChange={change} placeholder="WiFi, Pool, Spa, Parking, Restaurant" /></label>
          <label>Hotel Policies (Check-in/out, Cancellation rules)<textarea name="policies" rows="2" value={form.policies} onChange={change} placeholder="Check-in 2PM, Check-out 12PM, Free cancellation 48h prior" /></label>
          <button className="btn small">Save Hotel</button>{" "}
          <button type="button" className="btn small gray" onClick={() => { setForm(null); setEditId(null); }}>Cancel</button>
        </form>
      )}

      <div className="tabs">
        {["all", "approved", "pending", "rejected", "suspended"].map((st) => (
          <button key={st} className={"tab " + (filter === st ? "active" : "")} onClick={() => setFilter(st)}>{st}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Hotel</th><th>Location</th><th>Facilities</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {shown.map((h) => (
              <tr key={h._id}>
                <td><b>{h.name}</b><br /><Stars count={h.starRating || 0} size={12} /></td>
                <td>{h.city}, {h.country}<br /><span className="muted">{h.address}</span></td>
                <td><span className="muted">{(h.amenities || []).join(", ") || "-"}</span></td>
                <td><span className={"tag " + h.status}>{h.status}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button className="btn small gray" onClick={() => openEdit(h)}>Edit</button>
                    {h.status !== "approved" && <button className="btn small green" onClick={() => setStatus(h._id, "approve")}>Approve</button>}
                    {h.status === "pending" && <button className="btn small red" onClick={() => setStatus(h._id, "reject")}>Reject</button>}
                    {h.status === "approved" && <button className="btn small primary" onClick={() => setStatus(h._id, "suspend")}>Suspend</button>}
                    <button className="btn small red" onClick={() => remove(h)}>Delete</button>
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
