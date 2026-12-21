import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Check, Tag } from "lucide-react";
import { useSite } from "../../hooks/SiteContext";
import Reveal from "../../components/common/Reveal";

const FALLBACK_IMG = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800";

export default function Offers() {
  const { site } = useSite();
  const [copied, setCopied] = useState("");
  const activeOffers = (site.offers || []).filter((o) => o.isActive !== false);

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
        {activeOffers.map((c, i) => (
          <div className="box" key={(c.code || "") + i} style={{ marginBottom: 0, borderTop: "3px solid var(--gold)", textAlign: "center" }}>
            <span className="tag active">{c.tag || `${c.percent}% OFF`}</span>
            <h3 style={{ marginTop: 10 }}>{c.title}</h3>
            <p className="muted">{c.description}</p>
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
        {activeOffers.map((d, i) => (
          <Reveal key={(d.title || "") + i} delay={i * 90}>
            <div className="card">
              <div className="card-img">
                <img src={d.image || FALLBACK_IMG} alt={d.title} />
                <span className="badge">{d.tag || `${d.percent}% OFF`}</span>
              </div>
              <div className="card-body">
                {d.price && (
                  <div className="price">
                    {d.price} / Night {d.oldPrice && <span className="muted" style={{ textDecoration: "line-through", marginLeft: 8 }}>{d.oldPrice}</span>}
                  </div>
                )}
                <h3>{d.title}</h3>
                {d.hotel && <p className="muted" style={{ marginBottom: 6 }}>{d.hotel}</p>}
                <p>{d.description}</p>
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
      {!activeOffers.length && <p className="muted">No active offers at the moment. Check back soon!</p>}
    </>
  );
}
