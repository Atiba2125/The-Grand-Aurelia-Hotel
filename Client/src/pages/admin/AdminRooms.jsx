import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";
import { useSite } from "../../hooks/SiteContext";
import ImageUpload from "../../components/common/ImageUpload";

const empty = { hotelId: "", roomName: "", roomType: "Deluxe", description: "", pricePerNight: 22000, totalRooms: 3, maxGuests: 2, beds: 1, amenities: "", images: [], isActive: true, cleaningStatus: "clean" };

export default function AdminRooms() {
  const { site } = useSite();
  const categories = ["All", ...(site.roomCategories?.length ? site.roomCategories : ["Single", "Standard", "Deluxe", "Suite", "Villa"])];
  const [rooms, setRooms] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [cat, setCat] = useState("All");
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/admin/rooms").then((r) => setRooms(r.data.rooms));
    api.get("/admin/hotels").then((r) => setHotels(r.data.hotels));
  };
  useEffect(() => { load(); }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/admin/rooms/${editId}`, form);
      else await api.post("/admin/rooms", form);
      setMsg({ type: "success", text: editId ? "Room updated" : "New room added" });
      setForm(null);
      setEditId(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const quickStatus = async (id, body) => {
    await api.put(`/admin/rooms/${id}`, body);
    load();
  };

  const remove = async (r) => {
    if (!confirm(`Delete room "${r.roomName}"?`)) return;
    await api.delete(`/admin/rooms/${r._id}`);
    setMsg({ type: "success", text: "Room deleted" });
    load();
  };

  const openEdit = (r) => {
    setEditId(r._id);
    setForm({
      hotelId: r.hotelId?._id || "", roomName: r.roomName, roomType: r.roomType || "Deluxe",
      description: r.description || "", pricePerNight: r.pricePerNight, totalRooms: r.totalRooms,
      maxGuests: r.maxGuests, beds: r.beds || 1, amenities: (r.amenities || []).join(", "),
      images: r.images || [], isActive: r.isActive, cleaningStatus: r.cleaningStatus || "clean",
    });
  };

  const shown = cat === "All" ? rooms : rooms.filter((r) => r.roomType === cat);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Categories, Pricing, Images &amp; Status</div>
          <h2>Room Management</h2>
        </div>
        <button className="btn small" onClick={() => { setForm({ ...empty, hotelId: hotels[0]?._id || "" }); setEditId(null); }}>+ Add New Room</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {form && (
        <form className="box" onSubmit={save}>
          <h3>{editId ? "Edit Room Details" : "Add New Room"}</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Hotel Branch
              <select name="hotelId" required value={form.hotelId} onChange={change}>
                <option value="">Select branch...</option>
                {hotels.map((h) => <option key={h._id} value={h._id}>{h.name}</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Room Name<input name="roomName" required value={form.roomName} onChange={change} /></label>
            <label style={{ flex: 1 }}>Room Category
              <select name="roomType" value={form.roomType} onChange={change}>
                {categories.slice(1).map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Room Price / Night (PKR)<input name="pricePerNight" type="number" min="0" required value={form.pricePerNight} onChange={change} /></label>
            <label style={{ flex: 1 }}>Total Rooms (Availability)<input name="totalRooms" type="number" min="1" required value={form.totalRooms} onChange={change} /></label>
            <label style={{ flex: 1 }}>Max Guests<input name="maxGuests" type="number" min="1" required value={form.maxGuests} onChange={change} /></label>
            <label style={{ flex: 1 }}>Room Status
              <select name="cleaningStatus" value={form.cleaningStatus} onChange={change}>
                <option value="clean">Clean / Ready</option>
                <option value="dirty">Dirty</option>
                <option value="cleaning">Cleaning</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </label>
          </div>
          <label>Room Facilities (comma-separated)<input name="amenities" value={form.amenities} onChange={change} placeholder="AC, Smart TV, WiFi, Balcony" /></label>
          <ImageUpload label="Room Images" value={form.images} onChange={(imgs) => setForm({ ...form, images: imgs })} multiple />
          <label className="chk"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active &amp; Open for Booking</label>
          <button className="btn small">Save Room</button>{" "}
          <button type="button" className="btn small gray" onClick={() => { setForm(null); setEditId(null); }}>Cancel</button>
        </form>
      )}

      <div className="tabs">
        {categories.map((c) => (
          <button key={c} className={"tab " + (cat === c ? "active" : "")} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Room</th><th>Category</th><th>Price (PKR)</th><th>Units &amp; Capacity</th><th>Room Status</th><th>Availability</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r._id}>
                <td>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    {r.images?.[0] && <img src={r.images[0]} alt="" style={{ width: 54, height: 40, objectFit: "cover" }} />}
                    <div><b>{r.roomName}</b><br /><span className="muted">{r.hotelId?.name}</span></div>
                  </div>
                </td>
                <td><span className="tag">{r.roomType}</span></td>
                <td><b>PKR {r.pricePerNight.toLocaleString()}</b></td>
                <td>{r.totalRooms} rooms • {r.maxGuests} guests</td>
                <td>
                  <select style={{ width: "auto", padding: "5px 8px" }} value={r.cleaningStatus} onChange={(e) => quickStatus(r._id, { cleaningStatus: e.target.value })}>
                    <option value="clean">Clean</option>
                    <option value="dirty">Dirty</option>
                    <option value="cleaning">Cleaning</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </td>
                <td>
                  <button className={"btn small " + (r.isActive ? "green" : "gray")} onClick={() => quickStatus(r._id, { isActive: !r.isActive })}>
                    {r.isActive ? "Active" : "Inactive"}
                  </button>
                </td>
                <td>
                  <button className="btn small gray" onClick={() => openEdit(r)}>Edit</button>{" "}
                  <button className="btn small red" onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
