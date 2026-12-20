import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";
import Stars from "../../components/common/Stars";

export default function CustomerReviews() {
  const [reviews, setReviews] = useState([]);
  const [eligible, setEligible] = useState([]);
  const [form, setForm] = useState({ bookingId: "", rating: 5, comment: "" });
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reviews/my-reviews").then((r) => {
      setReviews(r.data.reviews);
      setEligible(r.data.eligibleBookings);
      if (r.data.eligibleBookings.length && !form.bookingId) {
        setForm((f) => ({ ...f, bookingId: r.data.eligibleBookings[0]._id }));
      }
    });
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/reviews", form);
      setForm({ bookingId: "", rating: 5, comment: "" });
      setMsg({ type: "success", text: "Thank you for submitting your review!" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/reviews/${editing._id}`, { rating: editing.rating, comment: editing.comment });
      setEditing(null);
      setMsg({ type: "success", text: "Review updated" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const remove = async (id) => {
    if (!confirm("Delete your review?")) return;
    await api.delete(`/reviews/${id}`);
    setMsg({ type: "success", text: "Review deleted" });
    load();
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Share Your Experience</div>
          <h2>Reviews &amp; Ratings</h2>
        </div>
        <span className="tag active">{reviews.length} Submitted</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {eligible.length > 0 && (
        <form className="box" onSubmit={submit}>
          <h3>Write a Review for Your Completed Stay</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Select Completed Booking
              <select required value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
                {eligible.map((b) => <option key={b._id} value={b._id}>{b.bookingReference} — {b.hotelId?.name} ({b.roomId?.roomName})</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Rating
              <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
              </select>
            </label>
          </div>
          <label>Your Review<textarea rows="3" required placeholder="How was your stay at The Grand Aurelia?" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /></label>
          <button className="btn small">Submit Review</button>
        </form>
      )}

      {editing && (
        <form className="box" onSubmit={saveEdit} style={{ borderLeft: "4px solid var(--gold)" }}>
          <h3>Edit Your Review</h3>
          <label>Rating
            <select value={editing.rating} onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
          </label>
          <label>Comment<textarea rows="3" required value={editing.comment} onChange={(e) => setEditing({ ...editing, comment: e.target.value })} /></label>
          <button className="btn small">Save Changes</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setEditing(null)}>Cancel</button>
        </form>
      )}

      <h3>My Previous Reviews</h3>
      {reviews.map((r) => (
        <div className="box" key={r._id}>
          <div className="row">
            <div>
              <b>{r.hotelId?.name}</b> &nbsp; <Stars count={r.rating} size={13} />
              <p style={{ marginTop: 6 }}>{r.comment}</p>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="btn small gray" onClick={() => setEditing({ _id: r._id, rating: r.rating, comment: r.comment })}>Edit</button>
              <button className="btn small red" onClick={() => remove(r._id)}>Delete</button>
            </div>
          </div>
          {r.adminReply && (
            <div style={{ background: "var(--cream)", padding: "8px 12px", borderLeft: "3px solid var(--gold)", marginTop: 8 }}>
              <b>Management Reply:</b> {r.adminReply}
            </div>
          )}
        </div>
      ))}
      {!reviews.length && <p className="muted">You haven't reviewed any stays yet. Reviews unlock once a stay is completed.</p>}
    </>
  );
}
