import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Utensils, ConciergeBell, Shirt, Waves, Dumbbell, Sparkles, Car, Building2 } from "lucide-react";
import api from "../../services/api";
import Reveal from "../../components/common/Reveal";

const u = (id) => `https://images.unsplash.com/${id}?w=800`;

const signatureFacilities = [
  { Icon: Utensils, title: "Fine Dining Restaurant", desc: "Multi-cuisine gourmet dining, royal breakfast buffet, and candlelit terrace dinners prepared by master chefs.", photo: u("photo-1517248135467-4c7edcad34c4") },
  { Icon: ConciergeBell, title: "24/7 Room Service", desc: "Freshly prepared dishes, desserts, and artisanal coffee delivered privately to your suite anytime.", photo: u("photo-1582719508461-905c673771fd") },
  { Icon: Shirt, title: "Express Laundry & Dry Clean", desc: "Same-day pressing, delicate garment dry cleaning, and steam care handled with precision.", photo: u("photo-1545173168-9f1947eebb7f") },
  { Icon: Waves, title: "Temperature-Controlled Pool", desc: "Infinity rooftop swimming pool with private cabanas, poolside refreshments, and skyline views.", photo: u("photo-1576013551627-0cc20b96c2a7") },
  { Icon: Dumbbell, title: "Fitness Center & Gym", desc: "State-of-the-art cardio, strength training equipment, and certified personal trainers available daily.", photo: u("photo-1534438327276-14e5300c3a48") },
  { Icon: Sparkles, title: "Aurelia Luxury Spa & Sauna", desc: "Rejuvenating aromatherapy massages, Moroccan hammam, steam room, and relaxation lounge.", photo: u("photo-1544161515-4ab6ce6db874") },
  { Icon: Car, title: "Chauffeur Airport Pickup", desc: "Private luxury sedan & SUV transfers to and from the airport with meet-and-greet assistance.", photo: u("photo-1549317661-bd32c8ce0db2") },
  { Icon: Building2, title: "Events, WiFi & Valet", desc: "High-speed fiber WiFi, grand banquet halls, executive boardrooms, and complimentary valet parking.", photo: u("photo-1519167758481-83f550bb49b3") },
];

export default function Services() {
  const [services, setServices] = useState([]);
  useEffect(() => {
    api.get("/services").then((r) => setServices(r.data.services || []));
  }, []);

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">The Grand Aurelia Hospitality</div>
          <h2>Hotel Services &amp; Facilities</h2>
        </div>
        <Link to="/my-bookings/services" className="btn small">Request a Service</Link>
      </div>

      <div className="grid" style={{ marginBottom: 50 }}>
        {signatureFacilities.map(({ Icon, title, desc, photo }, i) => (
          <Reveal key={title} delay={i * 70}>
            <div className="card">
              <div className="card-img">
                <img src={photo} alt={title} />
                <span className="badge icon-badge"><Icon size={18} strokeWidth={1.75} /></span>
              </div>
              <div className="card-body">
                <h3>{title}</h3>
                <p className="muted">{desc}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      {services.length > 0 && (
        <div className="box">
          <div className="section-subtitle">Guest Menu &amp; Add-ons</div>
          <h3>Bookable Hotel Services (PKR)</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Service</th><th>Category</th><th>Description</th><th>Price (PKR)</th></tr></thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s._id}>
                    <td><b>{s.name}</b></td>
                    <td><span className="tag">{s.category}</span></td>
                    <td className="muted">{s.description}</td>
                    <td><b>PKR {s.price.toLocaleString()}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 18 }}>
            <Link to="/my-bookings/services" className="btn small primary">Submit Service Request (Logged-in Guests)</Link>
          </div>
        </div>
      )}
    </>
  );
}
