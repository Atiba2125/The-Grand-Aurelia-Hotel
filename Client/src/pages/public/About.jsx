import { Link } from "react-router-dom";
import { PhoneCall, Award, Star, Leaf, ConciergeBell } from "lucide-react";
import Reveal from "../../components/common/Reveal";
import Stars from "../../components/common/Stars";

const u = (id) => `https://images.unsplash.com/${id}?w=800`;

const achievements = [
  [Award, "Best Luxury Hotel 2025", "Awarded by Hospitality Excellence Forum for five-star guest satisfaction."],
  [Star, "4.9 / 5 Guest Rating", "Consistently top-rated across verified stays in Lahore, Islamabad & Karachi."],
  [Leaf, "Eco-Luxury Certified", "Committed to sustainable hospitality, energy efficiency, and organic dining."],
  [ConciergeBell, "24/7 Concierge Standard", "Dedicated Reception, Housekeeping, and Room Service teams around the clock."],
];

export default function About() {
  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">The Grand Aurelia Hotel</div>
          <h2>About Us</h2>
        </div>
        <Link to="/rooms" className="btn small">Explore Rooms</Link>
      </div>

      <div className="about" style={{ marginBottom: 60 }}>
        <Reveal className="text">
          <Stars count={5} size={14} />
          <div className="section-subtitle" style={{ marginTop: 8 }}>Our Story &amp; History</div>
          <div className="section-title">A Legacy of Timeless Luxury</div>
          <p>Founded in 2012 in the heart of Lahore, <b>The Grand Aurelia Hotel</b> began with a singular dream: to craft a sanctuary where architectural elegance meets heartfelt Pakistani and international hospitality.</p>
          <p>Over the past decade, we expanded across Islamabad, Karachi, and Dubai — welcoming over 50,000 distinguished travellers, families, and corporate leaders with signature suites, fine dining, and royal care.</p>
          <div className="call">
            <div className="icon"><PhoneCall size={22} strokeWidth={1.5} /></div>
            <div><span className="muted">24/7 Reservations</span><br /><a href="tel:+923008554444">+92 300 855 4444</a></div>
          </div>
        </Reveal>
        <Reveal delay={150}><img className="img1" src={u("photo-1631049307264-da0ec9d70304")} alt="Luxury Suite" /></Reveal>
        <Reveal delay={300}><img className="img2" src={u("photo-1582719508461-905c673771fd")} alt="Grand Lobby" /></Reveal>
      </div>

      <div className="two-col" style={{ marginBottom: 50 }}>
        <div className="box" style={{ borderTop: "3px solid var(--gold)" }}>
          <div className="section-subtitle">Our Mission</div>
          <h3>Crafting Unforgettable Stays</h3>
          <p>To deliver seamless five-star comfort, authentic culinary experiences, and warm personalized care from the moment a guest reserves online until long after check-out.</p>
        </div>
        <div className="box" style={{ borderTop: "3px solid var(--gold)" }}>
          <div className="section-subtitle">Our Vision</div>
          <h3>Setting The Benchmark in Hospitality</h3>
          <p>To be recognized as the region's most trusted luxury hotel brand — blending heritage warmth, modern digital convenience, and sustainable world-class service.</p>
        </div>
      </div>

      <div className="head center">
        <div className="section-subtitle">Recognition &amp; Milestones</div>
        <div className="section-title">Hotel Achievements</div>
      </div>
      <div className="facilities" style={{ marginBottom: 50 }}>
        {achievements.map(([Icon, title, desc], i) => (
          <Reveal key={title} delay={i * 90}>
            <div className="facility">
              <div className="icon"><Icon size={36} strokeWidth={1.4} /></div>
              <h5>{title}</h5>
              <p className="muted">{desc}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="stats">
        <div className="stat"><b>14+</b>Years of Excellence</div>
        <div className="stat"><b>50,000+</b>Happy Guests</div>
        <div className="stat"><b>4</b>Luxury Locations</div>
        <div className="stat"><b>24/7</b>Guest Support</div>
      </div>
    </>
  );
}
