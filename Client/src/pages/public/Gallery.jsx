import { useState } from "react";
import { X } from "lucide-react";
import Reveal from "../../components/common/Reveal";

const u = (id) => `https://images.unsplash.com/${id}?w=900`;
const CATEGORIES = ["All", "Exterior", "Rooms", "Restaurant", "Swimming Pool", "Interior"];

const PHOTOS = [
  { cat: "Exterior", title: "The Grand Aurelia Facade", src: u("photo-1566073771259-6a8506099945") },
  { cat: "Exterior", title: "Evening Illuminated Courtyard", src: u("photo-1542314831-068cd1dbfeeb") },
  { cat: "Rooms", title: "Aurelia Deluxe King Room", src: u("photo-1631049307264-da0ec9d70304") },
  { cat: "Rooms", title: "Royal Family Suite", src: u("photo-1590490360182-c33d57733427") },
  { cat: "Rooms", title: "Presidential Penthouse", src: u("photo-1566665797739-1674de7a421a") },
  { cat: "Restaurant", title: "Aurelia Fine Dining Hall", src: u("photo-1517248135467-4c7edcad34c4") },
  { cat: "Restaurant", title: "Gourmet Terrace Breakfast", src: u("photo-1414235077428-338989a2e8c0") },
  { cat: "Swimming Pool", title: "Infinity Rooftop Pool", src: u("photo-1576013551627-0cc20b96c2a7") },
  { cat: "Swimming Pool", title: "Resort Poolside Cabanas", src: u("photo-1520250497591-112f2f40a3f4") },
  { cat: "Interior", title: "Grand Marble Lobby", src: u("photo-1582719508461-905c673771fd") },
  { cat: "Interior", title: "Executive Lounge & Atrium", src: u("photo-1551882547-ff40c63fe5fa") },
  { cat: "Interior", title: "Luxury Spa Sanctuary", src: u("photo-1544161515-4ab6ce6db874") },
];

export default function Gallery() {
  const [cat, setCat] = useState("All");
  const [lightbox, setLightbox] = useState(null);

  const shown = cat === "All" ? PHOTOS : PHOTOS.filter((p) => p.cat === cat);

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Visual Tour</div>
          <h2>Hotel Gallery</h2>
        </div>
        <span className="tag active">{shown.length} Photos</span>
      </div>

      <div className="tabs">
        {CATEGORIES.map((c) => (
          <button key={c} className={"tab " + (cat === c ? "active" : "")} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="grid">
        {shown.map((p, i) => (
          <Reveal key={p.title} delay={i * 50}>
            <div className="dest" style={{ height: 280, cursor: "pointer" }} onClick={() => setLightbox(p)}>
              <img src={p.src} alt={p.title} />
              <span><small>{p.cat}</small>{p.title}</span>
            </div>
          </Reveal>
        ))}
      </div>

      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.88)", display: "grid", placeItems: "center", padding: 20, cursor: "pointer" }}
        >
          <div style={{ maxWidth: 900, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.src} alt={lightbox.title} style={{ maxHeight: "80vh", margin: "0 auto", border: "3px solid var(--gold)" }} />
            <p style={{ color: "#fff", fontFamily: "Gilda Display", fontSize: 22, marginTop: 12 }}>{lightbox.title} <span className="tag" style={{ marginLeft: 8 }}>{lightbox.cat}</span></p>
            <button className="btn small light icon-btn" onClick={() => setLightbox(null)}><X size={14} /> Close</button>
          </div>
        </div>
      )}
    </>
  );
}
