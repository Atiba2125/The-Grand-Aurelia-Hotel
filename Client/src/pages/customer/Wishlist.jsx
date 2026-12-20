import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import HotelCard from "../../components/hotel/HotelCard";

export default function Wishlist() {
  const [hotels, setHotels] = useState([]);
  const load = () => api.get("/wishlist").then((r) => setHotels(r.data.hotels));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    await api.delete(`/wishlist/${id}`);
    load();
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Saved Properties</div>
          <h2>My Wishlist</h2>
        </div>
        <Link to="/rooms" className="btn small">Explore Rooms</Link>
      </div>
      <div className="grid">
        {hotels.map((h) => (
          <div key={h._id}>
            <HotelCard hotel={h} />
            <button className="btn small red" style={{ marginTop: 8, width: "100%" }} onClick={() => remove(h._id)}>Remove from Wishlist</button>
          </div>
        ))}
      </div>
      {!hotels.length && <p className="muted">No saved hotels yet. Click the heart icon on any hotel or room to save it here.</p>}
    </>
  );
}
