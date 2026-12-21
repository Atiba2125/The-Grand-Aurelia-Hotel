import { useState } from "react";
import { X } from "lucide-react";
import { useSite } from "../../hooks/SiteContext";
import Reveal from "../../components/common/Reveal";

export default function Gallery() {
  const { site } = useSite();
  const photos = site.gallery || [];
  const categories = ["All", ...new Set(photos.map((p) => p.category).filter(Boolean))];
  const [cat, setCat] = useState("All");
  const [lightbox, setLightbox] = useState(null);

  const shown = cat === "All" ? photos : photos.filter((p) => p.category === cat);

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Visual Tour — {site.siteName}</div>
          <h2>Hotel Gallery</h2>
        </div>
        <span className="tag active">{shown.length} Photos</span>
      </div>

      <div className="tabs">
        {categories.map((c) => (
          <button key={c} className={"tab " + (cat === c ? "active" : "")} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="grid">
        {shown.map((p, i) => (
          <Reveal key={(p.title || "") + i} delay={i * 50}>
            <div className="dest" style={{ height: 280, cursor: "pointer" }} onClick={() => setLightbox(p)}>
              <img src={p.image} alt={p.title} />
              <span><small>{p.category}</small>{p.title}</span>
            </div>
          </Reveal>
        ))}
      </div>
      {!shown.length && <p className="muted">No gallery photos available yet.</p>}

      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.88)", display: "grid", placeItems: "center", padding: 20, cursor: "pointer" }}
        >
          <div style={{ maxWidth: 900, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.image} alt={lightbox.title} style={{ maxHeight: "80vh", margin: "0 auto", border: "3px solid var(--gold)" }} />
            <p style={{ color: "#fff", fontFamily: "Gilda Display", fontSize: 22, marginTop: 12 }}>{lightbox.title} <span className="tag" style={{ marginLeft: 8 }}>{lightbox.category}</span></p>
            <button className="btn small light icon-btn" onClick={() => setLightbox(null)}><X size={14} /> Close</button>
          </div>
        </div>
      )}
    </>
  );
}
