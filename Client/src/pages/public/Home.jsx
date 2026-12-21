import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PhoneCall, BedDouble, Utensils, Waves, Car, ArrowRight, Tag } from "lucide-react";
import api from "../../services/api";
import { useSite } from "../../hooks/SiteContext";
import SearchBar from "../../components/hotel/SearchBar";
import HotelCard from "../../components/hotel/HotelCard";
import Reveal from "../../components/common/Reveal";
import Counter from "../../components/common/Counter";
import Stars from "../../components/common/Stars";
import FaqSection from "../../components/common/FaqSection";

const u = (id, w = 900) => `https://images.unsplash.com/${id}?w=${w}`;
const destinations = [
  ["Dubai", "UAE", "photo-1512453979798-5ea266f8880c"],
  ["Karachi", "Pakistan", "photo-1520250497591-112f2f40a3f4"],
  ["Lahore", "Pakistan", "photo-1564501049412-61c2a3083791"],
  ["Islamabad", "Pakistan", "photo-1542314831-068cd1dbfeeb"],
];
const facilities = [
  [BedDouble, "Comfort Rooms", "Clean, quiet and well equipped rooms for a great sleep."],
  [Utensils, "Fine Dining", "Master chefs serving local & international gourmet cuisine."],
  [Waves, "Pool & Spa", "Temperature-controlled rooftop pool, spa and wellness sanctuary."],
  [Car, "Valet & Pickup", "Complimentary valet parking and private airport transfers."],
];
const steps = [
  ["01", "Search", "Choose your destination, dates and number of guests."],
  ["02", "Compare", "See live availability, prices, photos and reviews."],
  ["03", "Book", "Confirm in a few clicks and download your invoice."],
];
const fallbackReviews = [
  { name: "Ayesha K.", city: "Lahore", rating: 5, text: "Booking took two minutes and the room was exactly as shown. Highly recommended." },
  { name: "Daniel R.", city: "Dubai", rating: 5, text: "Great prices and a clean interface. I found a perfect hotel for my family easily." },
  { name: "Hamza S.", city: "Karachi", rating: 5, text: "The rooftop pool, room service, and check-in hospitality felt truly five-star." },
];

export default function Home() {
  const { site } = useSite();
  const [hotels, setHotels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [liveReviews, setLiveReviews] = useState([]);
  const [slide, setSlide] = useState(0);

  const slides = site.banners?.length ? site.banners : [{ image: u("photo-1566073771259-6a8506099945", 1800), subtitle: "Luxury Hotels & Best Resorts", title: "Enjoy a Luxury Experience" }];
  const activeOffers = (site.offers || []).filter((o) => o.isActive !== false);
  const galleryPreview = (site.gallery || []).slice(0, 4);
  const currency = site.currency || "PKR";

  useEffect(() => {
    api.get("/hotels/featured").then((res) => setHotels(res.data.hotels || [])).catch(() => {});
    api.get("/rooms").then((res) => setRooms((res.data.rooms || []).slice(0, 3))).catch(() => {});
    api.get("/reviews").then((res) => setLiveReviews((res.data.reviews || []).slice(0, 3))).catch(() => {});
  }, []);
  // change slide every 6 seconds
  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  const shownReviews = liveReviews.length
    ? liveReviews.map((r) => ({ name: r.userId?.name || "Verified Guest", city: r.hotelId?.city || r.hotelId?.name || "Guest", rating: r.rating || 5, text: r.comment }))
    : fallbackReviews;

  return (
    <>
      {/* Hero slider (Admin-controlled Homepage Banners) */}
      <header className="slider">
        {slides.map((s, i) => (
          <div key={i} className={"slide " + (i === slide % slides.length ? "active" : "")}>
            <div className="slide-bg" style={{ backgroundImage: `url(${s.image})` }} />
            <div className="caption">
              <Stars count={5} size={15} />
              <h4>{s.subtitle}</h4>
              <h1>{s.title}</h1>
              <Link to="/rooms" className="btn light">Rooms &amp; Suites</Link>
            </div>
          </div>
        ))}
        <div className="dots">
          {slides.map((_, i) => <button key={i} className={i === slide % slides.length ? "on" : ""} onClick={() => setSlide(i)} aria-label={`Slide ${i + 1}`} />)}
        </div>
      </header>

      <div className="booking"><SearchBar /></div>

      {/* About (Admin-controlled Introduction) */}
      <section className="section">
        <div className="about">
          <Reveal className="text">
            <Stars count={5} size={14} />
            <div className="section-subtitle">{site.siteName}</div>
            <div className="section-title">{site.aboutTitle || "Enjoy a Luxury Experience"}</div>
            <p>{site.aboutIntro}</p>
            <p>{site.bookingInfo}</p>
            <div className="call">
              <div className="icon"><PhoneCall size={22} strokeWidth={1.5} /></div>
              <div><span className="muted">Reservation</span><br /><a href={`tel:${site.contactPhone}`}>{site.contactPhone}</a></div>
            </div>
          </Reveal>
          <Reveal delay={150}><img className="img1" src={site.aboutImages?.[0] || u("photo-1631049307264-da0ec9d70304")} alt="Room" /></Reveal>
          <Reveal delay={300}><img className="img2" src={site.aboutImages?.[1] || u("photo-1582719508461-905c673771fd")} alt="Hotel" /></Reveal>
        </div>
      </section>

      {/* Featured Rooms & Special Offers */}
      {rooms.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <Reveal className="head">
            <div className="section-subtitle">Signature Accommodations</div>
            <div className="section-title">Featured Rooms &amp; Suites</div>
          </Reveal>
          <div className="grid">
            {rooms.map((r, i) => (
              <Reveal key={r._id} delay={i * 100}>
                <Link to={`/rooms/${r._id}`} className="card">
                  <div className="card-img">
                    <img src={r.images?.[0] || u("photo-1631049307264-da0ec9d70304")} alt={r.roomName} />
                    <span className="badge">{r.roomType}</span>
                  </div>
                  <div className="card-body">
                    <div className="price">{currency} {r.pricePerNight.toLocaleString()} / Night</div>
                    <h3>{r.roomName}</h3>
                    <p className="muted">{r.hotelId?.name} • Max {r.maxGuests} Guests</p>
                    <div className="line" />
                    <div className="card-foot">
                      <span className="muted">{(r.amenities || []).slice(0, 3).join(" · ")}</span>
                      <span className="more icon-inline">Book <ArrowRight size={14} /></span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
          {activeOffers.length > 0 && (
            <div className="box row" style={{ marginTop: 34, background: "var(--cream)", borderLeft: "4px solid var(--gold)" }}>
              <div className="icon-inline" style={{ gap: 12 }}>
                <Tag size={22} color="var(--gold)" />
                <div>
                  <div className="section-subtitle" style={{ marginBottom: 2 }}>Special Offers &amp; Promo Codes</div>
                  <b>
                    {activeOffers.slice(0, 2).map((o, idx) => (
                      <span key={o.code + idx}>
                        {idx > 0 ? " · " : ""}Use code <code>{o.code}</code> for {o.percent}% off ({o.title})
                      </span>
                    ))}
                  </b>
                </div>
              </div>
              <Link to="/offers" className="btn small">View All Offers</Link>
            </div>
          )}
        </section>
      )}

      {/* Featured hotels */}
      <section className="band cream">
        <div className="inner">
          <Reveal className="head">
            <div className="section-subtitle">The Grand Aurelia Hotel</div>
            <div className="section-title">Hotels &amp; Suites</div>
          </Reveal>
          <div className="grid">
            {hotels.map((h, i) => <Reveal key={h._id} delay={i * 100}><HotelCard hotel={h} /></Reveal>)}
          </div>
          {!hotels.length && <p className="muted">No hotels yet.</p>}
          <div className="center" style={{ marginTop: 50 }}><Link to="/hotels" className="btn primary">View all hotels</Link></div>
        </div>
      </section>

      {/* Destinations */}
      <section className="band black">
        <div className="inner">
          <Reveal className="head">
            <div className="section-subtitle">Where to go</div>
            <div className="section-title">Popular Destinations</div>
          </Reveal>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))" }}>
            {destinations.map(([city, country, photo], i) => (
              <Reveal key={city} delay={i * 100}>
                <Link to={`/hotels?city=${city}`} className="dest">
                  <img src={u(photo, 700)} alt={city} />
                  <span><small>{country}</small>{city}</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Parallax + counters */}
      <section className="parallax">
        <Reveal>
          <div className="section-subtitle">Your Perfect Stay</div>
          <div className="section-title">Enjoy The Best Moments of Life</div>
          <Link to="/hotels" className="btn light">Explore Now</Link>
          <div className="counters">
            <div><b><Counter to={1200} suffix="+" /></b><span>Hotels</span></div>
            <div><b><Counter to={50000} suffix="+" /></b><span>Happy Guests</span></div>
            <div><b><Counter to={85} suffix="+" /></b><span>Cities</span></div>
            <div><b>4.8</b><span>Avg. Rating</span></div>
          </div>
        </Reveal>
      </section>

      {/* Facilities */}
      <section className="section">
        <Reveal className="head center">
          <div className="section-subtitle">Hotel Facilities</div>
          <div className="section-title">Luxury Services</div>
        </Reveal>
        <div className="facilities">
          {facilities.map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 100}>
              <div className="facility"><div className="icon"><Icon size={38} strokeWidth={1.4} /></div><h5>{t}</h5><p className="muted">{d}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="band black">
        <div className="inner">
          <Reveal className="head"><div className="section-subtitle">Simple &amp; Fast</div><div className="section-title">How It Works</div></Reveal>
          <div className="facilities">
            {steps.map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 120}><div className="step"><div className="num">{n}</div><h5>{t}</h5><p>{d}</p></div></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Hotel Image Gallery Preview (Admin-controlled) */}
      <section className="section">
        <Reveal className="head center">
          <div className="section-subtitle">Visual Experience</div>
          <div className="section-title">Hotel Image Gallery</div>
        </Reveal>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
          {galleryPreview.map((g, i) => (
            <Reveal key={(g.title || "") + i} delay={i * 90}>
              <Link to="/gallery" className="dest" style={{ height: 260 }}>
                <img src={g.image} alt={g.title} />
                <span><small>{g.category || "Gallery"}</small>{g.title}</span>
              </Link>
            </Reveal>
          ))}
        </div>
        <div className="center" style={{ marginTop: 34 }}>
          <Link to="/gallery" className="btn primary">Explore Full Gallery</Link>
        </div>
      </section>

      {/* Testimonials (Live Customer Reviews) */}
      <section className="band cream">
        <div className="inner">
          <Reveal className="head center"><div className="section-subtitle">Testimonials</div><div className="section-title">What Our Guests Say</div></Reveal>
          <div className="facilities" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))" }}>
            {shownReviews.map((r, i) => (
              <Reveal key={r.name + i} delay={i * 120}>
                <div className="testimonial">
                  <Stars count={r.rating} size={14} />
                  <p>“{r.text}”</p>
                  <div className="who"><i>{r.name[0]}</i><div><b style={{ color: "var(--dark)" }}>{r.name}</b><br /><span className="muted">{r.city}</span></div></div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="section">
        <Reveal className="head center">
          <div className="section-subtitle">Have Questions?</div>
          <div className="section-title">Frequently Asked Questions</div>
        </Reveal>
        <FaqSection />
      </section>

      <section className="cta">
        <Reveal>
          <div className="section-subtitle">The Grand Aurelia Experience</div>
          <h2>Book Your Royal Stay Today</h2>
          <p>Experience signature suites, gourmet dining, spa &amp; wellness across our flagship destinations.</p>
          <Link to="/hotels" className="btn light">Explore Rooms</Link>
        </Reveal>
      </section>
    </>
  );
}
