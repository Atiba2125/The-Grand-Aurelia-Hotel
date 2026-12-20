import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Star, ArrowRight, MapPin, Heart } from "lucide-react";
import Stars from "../common/Stars";
import api from "../../services/api";
import { useAuth } from "../../hooks/AuthContext";

const FALLBACK = "https://placehold.co/800x600?text=Grand+Aurelia";

export default function HotelCard({ hotel, query = "" }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);

  const toggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return navigate("/login");
    if (user.role !== "customer") return;
    try {
      if (saved) await api.delete(`/wishlist/${hotel._id}`);
      else await api.post(`/wishlist/${hotel._id}`);
      setSaved(!saved);
    } catch {}
  };

  return (
    <Link to={`/hotels/${hotel._id}${query}`} className="card">
      <div className="card-img">
        <img src={hotel.images?.[0] || FALLBACK} alt={hotel.name} />
        {(!user || user.role === "customer") && (
          <button
            type="button"
            className={"wish-btn " + (saved ? "saved" : "")}
            onClick={toggleWishlist}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            title={saved ? "Saved in Wishlist" : "Save to Wishlist"}
          >
            <Heart size={16} fill={saved ? "currentColor" : "none"} />
          </button>
        )}
        <span className="badge icon-inline"><Star size={12} fill="currentColor" /> {hotel.averageRating || "New"}</span>
      </div>
      <div className="card-body">
        <div className="price">{hotel.startingPrice ? `PKR ${hotel.startingPrice.toLocaleString()} / Night` : `${hotel.city}`}</div>
        <h3>{hotel.name}</h3>
        <Stars count={hotel.starRating || 0} size={13} />
        <div className="line" />
        <div className="card-foot">
          <span className="muted icon-inline"><MapPin size={13} /> {hotel.city}, {hotel.country}</span>
          <span className="more icon-inline">Details <ArrowRight size={14} /></span>
        </div>
      </div>
    </Link>
  );
}
