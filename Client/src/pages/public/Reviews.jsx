import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import api, { errMsg } from "../../services/api";
import { useAuth } from "../../hooks/AuthContext";
import Stars from "../../components/common/Stars";

const featuredTestimonials = [
  { _id: "t1", name: "Ayesha Kamran", city: "Lahore", rating: 5, comment: "Impeccable five-star hospitality at The Grand Aurelia. The suite, rooftop pool, and staff courtesy exceeded every expectation." },
  { _id: "t2", name: "Daniel Roberts", city: "Dubai", rating: 5, comment: "Smooth online booking, transparent PKR pricing, and the fine dining restaurant was extraordinary." },
  { _id: "t3", name: "Hamza Siddiqui", city: "Islamabad", rating: 5, comment: "Clean rooms, peaceful atmosphere, and instant check-in. Easily our favorite luxury hotel." },
];

export default function Reviews() {
  const { user } = useAuth();
  const [data, setData] = useState({ reviews: [], averageRating: 5, total: 0 });
  const [eligible, setEligible] = useState([]);
  const [form, setForm] = useState({ bookingId: "", rating: 5, comment: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reviews").then((r) => setData(r.data));
    if (user?.role === "customer") {
      api.get("/reviews/my-reviews").then((r) => {
        setEligible(r.data.eligibleBookings || []);
        if (r.data.eligibleBookings?.length) setForm((f) => ({ ...f, bookingId: r.data.eligibleBookings[0]._id }));
      }).catch(() => {});
    }
  };
  useEffect(() => { load(); }, [user]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/reviews", form);
      setForm({ bookingId: "", rating: 5, comment: "" });
      setMsg({ type: "success", text: "Thank you! Your review has been published." });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Guest Feedback</div>
          <h2>Reviews &amp; Testimonials</h2>
        </div>
        <span className="tag active icon-inline"><Star size={13} fill="currentColor" /> {data.averageRating} Average Rating</span>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {/* Submit review (logged-in customers only) */}
      <div className="box" style={{ borderLeft: "4px solid var(--gold)", marginBottom: 30 }}>
        {!user ? (
          <div className="row">
            <div>
              <h3>Stayed at The Grand Aurelia?</h3>
              <p className="muted">Sign in with your customer account to share your rating and feedback.</p>
            </div>
            <Link to="/login" className="btn small">Sign In to Review</Link>
          </div>
        ) : user.role !== "customer" ? (
          <p className="muted">Reviews can only be submitted by logged-in customer accounts after a completed stay.</p>
        ) : eligible.length > 0 ? (
          <form onSubmit={submit}>
            <h3>Write a Verified Guest Review</h3>
            <div className="row">
              <label style={{ flex: 2 }}>Select Completed Stay
                <select required value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
                  {eligible.map((b) => <option key={b._id} value={b._id}>{b.bookingReference} — {b.hotelId?.name}</option>)}
                </select>
              </label>
              <label style={{ flex: 1 }}>Rating
                <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </label>
            </div>
            <label>Your Feedback<textarea rows="3" required value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="Share your experience..." /></label>
            <button className="btn small">Submit Review</button>
          </form>
        ) : (
          <div className="row">
            <p className="muted" style={{ margin: 0 }}>Once your stay is completed, you can submit a verified review here or manage existing reviews in your Guest Portal.</p>
            <Link to="/my-bookings/reviews" className="btn small gray">My Reviews</Link>
          </div>
        )}
      </div>

      {data.reviews.length > 0 && (
        <>
          <h3>Verified Customer Reviews ({data.total})</h3>
          {data.reviews.map((r) => (
            <div className="box" key={r._id}>
              <b>{r.userId?.name || "Guest"}</b> — <span className="muted">{r.hotelId?.name}</span> &nbsp; <Stars count={r.rating} size={13} />
              <p style={{ marginTop: 6 }}>{r.comment}</p>
              {r.adminReply && (
                <div style={{ background: "var(--cream)", padding: "8px 14px", borderLeft: "3px solid var(--gold)", marginTop: 8 }}>
                  <b>The Grand Aurelia Management:</b> {r.adminReply}
                </div>
              )}
            </div>
          ))}
        </>
      )}

      <h3 style={{ marginTop: 30 }}>Featured Guest Testimonials</h3>
      <div className="facilities" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(270px, 100%), 1fr))" }}>
        {featuredTestimonials.map((t) => (
          <div className="testimonial" key={t._id}>
            <Stars count={t.rating} size={14} />
            <p>“{t.comment}”</p>
            <div className="who"><i>{t.name[0]}</i><div><b style={{ color: "var(--dark)" }}>{t.name}</b><br /><span className="muted">{t.city}</span></div></div>
          </div>
        ))}
      </div>
    </>
  );
}
