import { Link } from "react-router-dom";
import { PhoneCall, Award, Star, Leaf, ConciergeBell, Clock, ShieldCheck } from "lucide-react";
import { useSite, formatTime12 } from "../../hooks/SiteContext";
import Reveal from "../../components/common/Reveal";
import Stars from "../../components/common/Stars";

const achievements = [
  [Award, "Best Luxury Hotel 2025", "Awarded by Hospitality Excellence Forum for five-star guest satisfaction."],
  [Star, "4.9 / 5 Guest Rating", "Consistently top-rated across verified stays in Lahore, Islamabad & Karachi."],
  [Leaf, "Eco-Luxury Certified", "Committed to sustainable hospitality, energy efficiency, and organic dining."],
  [ConciergeBell, "24/7 Concierge Standard", "Dedicated Reception, Housekeeping, and Room Service teams around the clock."],
];

export default function About() {
  const { site } = useSite();

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">{site.siteName}</div>
          <h2>About Us</h2>
        </div>
        <Link to="/rooms" className="btn small">Explore Rooms</Link>
      </div>

      <div className="about" style={{ marginBottom: 60 }}>
        <Reveal className="text">
          <Stars count={5} size={14} />
          <div className="section-subtitle" style={{ marginTop: 8 }}>Our Story &amp; History</div>
          <div className="section-title">{site.aboutTitle || "A Legacy of Timeless Luxury"}</div>
          <p>{site.aboutIntro}</p>
          <p>{site.aboutStory}</p>
          <div className="call">
            <div className="icon"><PhoneCall size={22} strokeWidth={1.5} /></div>
            <div><span className="muted">24/7 Reservations</span><br /><a href={`tel:${site.contactPhone}`}>{site.contactPhone}</a></div>
          </div>
        </Reveal>
        <Reveal delay={150}><img className="img1" src={site.aboutImages?.[0] || "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800"} alt="Luxury Suite" /></Reveal>
        <Reveal delay={300}><img className="img2" src={site.aboutImages?.[1] || "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800"} alt="Grand Lobby" /></Reveal>
      </div>

      <div className="two-col" style={{ marginBottom: 40 }}>
        <div className="box" style={{ borderTop: "3px solid var(--gold)" }}>
          <div className="section-subtitle">Our Mission</div>
          <h3>Crafting Unforgettable Stays</h3>
          <p>{site.aboutMission}</p>
        </div>
        <div className="box" style={{ borderTop: "3px solid var(--gold)" }}>
          <div className="section-subtitle">Our Vision</div>
          <h3>Setting The Benchmark in Hospitality</h3>
          <p>{site.aboutVision}</p>
        </div>
      </div>

      {/* Live Hotel Policies & Booking Info */}
      <div className="box" style={{ marginBottom: 50, borderLeft: "4px solid var(--gold)" }}>
        <div className="section-subtitle">Guest Guidelines</div>
        <h3>Hotel Policies &amp; Booking Information</h3>
        <div className="two-col" style={{ marginTop: 14 }}>
          <div>
            <p className="icon-row"><Clock size={16} color="var(--gold)" /> <span><b>Check-in / Check-out:</b> Check-in from <b>{formatTime12(site.checkInTime)}</b> · Check-out by <b>{formatTime12(site.checkOutTime)}</b></span></p>
            <p className="icon-row"><ShieldCheck size={16} color="var(--gold)" /> <span><b>Booking Information:</b> {site.bookingInfo}</span></p>
          </div>
          <div>
            <p><b>Hotel Policies:</b> {site.bookingPolicies}</p>
            <p><b>Cancellation Policy:</b> {site.cancellationPolicy}</p>
          </div>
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
