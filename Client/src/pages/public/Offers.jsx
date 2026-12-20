import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Check, Tag } from "lucide-react";
import Reveal from "../../components/common/Reveal";

const u = (id) => `https://images.unsplash.com/${id}?w=800`;

const coupons = [
  { code: "AURELIA20", discount: "20% OFF", title: "Seasonal Weekend Escape", desc: "Valid on Deluxe Rooms & Royal Suites for weekend stays." },
  { code: "FAMILY15", discount: "15% OFF", title: "Family Retreat Discount", desc: "Save 15% when booking Family Suites or Oceanfront Villas." },
  { code: "WELCOME10", discount: "10% OFF", title: "First Online Booking", desc: "Instant 10% welcome discount on any room category." },
];

const packages = [
  { tag: "20% OFF", code: "AURELIA20", title: "Weekend Luxury Escape", hotel: "The Grand Aurelia — Lahore", price: "PKR 17,600", oldPrice: "PKR 22,000", desc: "2-night luxury stay with complimentary buffet breakfast & Aurelia Spa access.", photo: "photo-1566073771259-6a8506099945" },
  { tag: "15% OFF", code: "FAMILY15", title: "Seaside Family Package", hotel: "The Grand Aurelia — Karachi", price: "PKR 46,750", oldPrice: "PKR 55,000", desc: "Oceanfront Villa with late check-out, kids dining & private pool.", photo: "photo-1520250497591-112f2f40a3f4" },
  { tag: "HONEYMOON", code: "AURELIA20", title: "Royal Honeymoon Package", hotel: "The Grand Aurelia — Islamabad", price: "PKR 20,800", oldPrice: "PKR 26,000", desc: "Candlelit Margalla terrace dinner, floral suite decor & airport pickup.", photo: "photo-1542314831-068cd1dbfeeb" },
  { tag: "BUSINESS", code: "WELCOME10", title: "Executive Corporate Stay", hotel: "The Grand Aurelia — Dubai", price: "PKR 55,800", oldPrice: "PKR 62,000", desc: "Skyline Suite with express laundry, high-speed WiFi & chauffeur transfer.", photo: "photo-1564501049412-61c2a3083791" },
];

export default function Offers() {
  const [copied, setCopied] = useState("");

  const copy = (code) => {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(""), 2000);
  };

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Seasonal Discounts &amp; Promo Codes</div>
          <h2>Offers &amp; Packages</h2>
        </div>
        <Link to="/rooms" className="btn small">Browse Rooms</Link>
      </div>

      {/* Discount Coupons */}
      <h3 style={{ marginBottom: 14 }}>Active Discount Coupons</h3>
      <div className="facilities" style={{ marginBottom: 42 }}>
        {coupons.map((c) => (
          <div className="box" key={c.code} style={{ marginBottom: 0, borderTop: "3px solid var(--gold)", textAlign: "center" }}>
            <span className="tag active">{c.discount}</span>
            <h3 style={{ marginTop: 10 }}>{c.title}</h3>
            <p className="muted">{c.desc}</p>
            <div style={{ background: "var(--cream)", padding: "10px 14px", margin: "12px 0", fontFamily: "Barlow Condensed", fontSize: 22, letterSpacing: 4, color: "var(--dark)" }}>
              {c.code}
            </div>
            <button className="btn small primary icon-btn" onClick={() => copy(c.code)}>
              {copied === c.code ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy Coupon Code</>}
            </button>
          </div>
        ))}
      </div>

      {/* Promotional Packages */}
      <h3 style={{ marginBottom: 16 }}>Special Room Offers &amp; Promotional Packages</h3>
      <div className="grid">
        {packages.map((d, i) => (
          <Reveal key={d.title} delay={i * 90}>
            <div className="card">
              <div className="card-img">
                <img src={u(d.photo)} alt={d.title} />
                <span className="badge">{d.tag}</span>
              </div>
              <div className="card-body">
                <div className="price">
                  {d.price} / Night <span className="muted" style={{ textDecoration: "line-through", marginLeft: 8 }}>{d.oldPrice}</span>
                </div>
                <h3>{d.title}</h3>
                <p className="muted" style={{ marginBottom: 6 }}>{d.hotel}</p>
                <p>{d.desc}</p>
                <div className="line" />
                <div className="row">
                  <span className="tag icon-inline"><Tag size={12} /> Code: {d.code}</span>
                  <Link to="/rooms" className="btn small">Book Package</Link>
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </>
  );
}
