import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import api, { errMsg } from "../../services/api";
import Stars from "../../components/common/Stars";

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [replyText, setReplyText] = useState({});
  const [msg, setMsg] = useState("");

  const load = () => api.get("/admin/reviews").then((r) => setReviews(r.data.reviews));
  useEffect(() => { load(); }, []);

  const sendReply = async (id) => {
    try {
      await api.patch(`/admin/reviews/${id}/reply`, { adminReply: replyText[id] || "" });
      setMsg("Reply saved");
      load();
    } catch (err) { setMsg(errMsg(err)); }
  };

  const remove = async (id) => {
    if (!confirm("Remove this inappropriate review?")) return;
    await api.delete(`/reviews/${id}`);
    setMsg("Review removed");
    load();
  };

  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "0.0";

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Guest Feedback &amp; Moderation</div>
          <h2>Reviews &amp; Ratings</h2>
        </div>
        <span className="tag active icon-inline"><Star size={13} fill="currentColor" /> Avg Rating: {avg} ({reviews.length} Reviews)</span>
      </div>

      {msg && <div className="success">{msg}</div>}

      {reviews.map((r) => (
        <div className="box" key={r._id}>
          <div className="row">
            <div>
              <b>{r.hotelId?.name}</b> — {r.userId?.name} &nbsp; <Stars count={r.rating} size={13} />
              <p style={{ marginTop: 6 }}>{r.comment}</p>
            </div>
            <button className="btn small red" onClick={() => remove(r._id)}>Remove Review</button>
          </div>
          {r.adminReply && (
            <div style={{ background: "var(--cream)", padding: "10px 14px", borderLeft: "3px solid var(--gold)", marginBottom: 10 }}>
              <b>Management Reply:</b> {r.adminReply}
            </div>
          )}
          <div className="row" style={{ marginTop: 10 }}>
            <input
              style={{ flex: 1 }}
              placeholder="Write a reply to this guest review..."
              value={replyText[r._id] !== undefined ? replyText[r._id] : r.adminReply || ""}
              onChange={(e) => setReplyText({ ...replyText, [r._id]: e.target.value })}
            />
            <button className="btn small primary" onClick={() => sendReply(r._id)}>Reply</button>
          </div>
        </div>
      ))}
      {!reviews.length && <p className="muted">No customer reviews yet.</p>}
    </>
  );
}
