import { Link } from "react-router-dom";
import Reveal from "../../components/common/Reveal";

const u = (id) => `https://images.unsplash.com/${id}?w=800`;
const cities = [
  { city: "Dubai", country: "UAE", desc: "Luxury skyscrapers, rooftop pools & beach resorts.", photo: "photo-1512453979798-5ea266f8880c" },
  { city: "Karachi", country: "Pakistan", desc: "Seaside resorts and coastal dining experiences.", photo: "photo-1520250497591-112f2f40a3f4" },
  { city: "Lahore", country: "Pakistan", desc: "Rich heritage hotels next to historic landmarks.", photo: "photo-1564501049412-61c2a3083791" },
  { city: "Islamabad", country: "Pakistan", desc: "Peaceful stays with Margalla Hills views.", photo: "photo-1542314831-068cd1dbfeeb" },
  { city: "Murree", country: "Pakistan", desc: "Cool mountain retreats surrounded by pine forests.", photo: "photo-1501785888041-af3ef285b470" },
  { city: "Skardu", country: "Pakistan", desc: "Serene valleys and scenic boutique lodges.", photo: "photo-1464822759023-fed622ff2c3b" },
];

export default function Destinations() {
  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Explore The World</div>
          <h2>Popular Destinations</h2>
        </div>
        <Link to="/hotels" className="btn small">All Hotels</Link>
      </div>

      <div className="grid">
        {cities.map((c, i) => (
          <Reveal key={c.city} delay={i * 80}>
            <Link to={`/hotels?city=${c.city}`} className="card">
              <div className="card-img">
                <img src={u(c.photo)} alt={c.city} />
                <span className="badge">{c.country}</span>
              </div>
              <div className="card-body">
                <h3>{c.city}</h3>
                <p className="muted">{c.desc}</p>
                <div className="line" />
                <div className="card-foot">
                  <span className="muted">Explore stays</span>
                  <span className="more">View Hotels →</span>
                </div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </>
  );
}
