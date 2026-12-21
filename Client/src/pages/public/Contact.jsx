import { useState } from "react";
import { MapPin, Phone, Mail, Clock, MessageCircle, Globe, Send } from "lucide-react";
import api, { errMsg } from "../../services/api";
import { useSite, formatTime12 } from "../../hooks/SiteContext";

export default function Contact() {
  const { site } = useSite();
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const waNum = String(site.whatsappNumber || "923008554444").replace(/[^\d]/g, "");

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setMsg({ type: "", text: "" });
    try {
      const res = await api.post("/contact", form);
      setMsg({ type: "success", text: res.data.message });
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">24/7 Guest Support</div>
          <h2>Contact Us</h2>
        </div>
        <a className="btn small green icon-btn" href={`https://wa.me/${waNum}`} target="_blank" rel="noreferrer">
          <MessageCircle size={15} /> WhatsApp Concierge
        </a>
      </div>

      <div className="contact-grid">
        <div className="box">
          <div className="section-subtitle">{site.siteName} Desk</div>
          <h3>Contact Information</h3>
          <p className="muted">Have a question about reservations, events, airport transfers, or group bookings? Reach out anytime.</p>
          <div className="line" />
          <p className="icon-row"><MapPin size={16} color="var(--gold)" /> <span><b>Hotel Address:</b><br /><span className="muted">{site.address}</span></span></p>
          <p className="icon-row"><Phone size={16} color="var(--gold)" /> <span><b>Reservation Phone:</b><br /><span className="muted">{site.contactPhone}</span></span></p>
          <p className="icon-row"><Mail size={16} color="var(--gold)" /> <span><b>Email Address:</b><br /><span className="muted">{site.contactEmail}</span></span></p>
          <p className="icon-row"><Clock size={16} color="var(--gold)" /> <span><b>Check-in / Check-out:</b><br /><span className="muted">Check-in: {formatTime12(site.checkInTime)} · Check-out: {formatTime12(site.checkOutTime)} (Front Desk 24/7)</span></span></p>
          <div className="line" />
          <b>Follow Us:</b>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            {[
              ["Facebook", "https://facebook.com"],
              ["Instagram", "https://instagram.com"],
              ["X / Twitter", "https://x.com"],
              ["LinkedIn", "https://linkedin.com"],
            ].map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noreferrer" className="demo-btn icon-inline">
                <Globe size={13} /> {name}
              </a>
            ))}
          </div>
        </div>

        <form className="box" onSubmit={submit}>
          <div className="section-subtitle">Send A Message</div>
          <h3>Write to Us</h3>
          {msg.text && <div className={msg.type}>{msg.text}</div>}
          <div className="row">
            <label style={{ flex: 1 }}>Your Name<input name="name" required value={form.name} onChange={change} placeholder="Ali Khan" /></label>
            <label style={{ flex: 1 }}>Email Address<input name="email" type="email" required value={form.email} onChange={change} placeholder="ali@example.com" /></label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Phone Number<input name="phone" value={form.phone} onChange={change} placeholder="+92 300 1234567" /></label>
            <label style={{ flex: 1 }}>Subject<input name="subject" required value={form.subject} onChange={change} placeholder="Reservation Inquiry" /></label>
          </div>
          <label>Message<textarea name="message" rows="4" required value={form.message} onChange={change} placeholder="How can we assist you?" /></label>
          <button className="btn icon-btn" disabled={sending}><Send size={15} /> {sending ? "Sending..." : "Send Message"}</button>
        </form>
      </div>

      <div className="box" style={{ padding: 0, overflow: "hidden" }}>
        <iframe
          title={`${site.siteName} Location`}
          src={`https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery || site.address || "Lahore Pakistan")}&output=embed`}
          width="100%"
          height="360"
          style={{ border: 0, display: "block" }}
          loading="lazy"
        />
      </div>
    </>
  );
}
