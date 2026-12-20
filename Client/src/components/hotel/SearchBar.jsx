import { useState } from "react";
import { useNavigate } from "react-router-dom";

export const today = (add = 0) => new Date(Date.now() + add * 86400000).toISOString().slice(0, 10);

export default function SearchBar({ initial = {} }) {
  const navigate = useNavigate();
  const [f, setF] = useState({ city: "", checkIn: today(1), checkOut: today(2), guests: 1, rooms: 1, ...initial });
  const change = (e) => setF({ ...f, [e.target.name]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    if (f.checkOut <= f.checkIn) return alert("Check-out must be after check-in");
    navigate("/hotels?" + new URLSearchParams(f).toString());
  };

  return (
    <form className="search" onSubmit={submit}>
      <label>Destination<input name="city" placeholder="City or hotel" value={f.city} onChange={change} /></label>
      <label>Check-in<input type="date" name="checkIn" min={today()} value={f.checkIn} onChange={change} /></label>
      <label>Check-out<input type="date" name="checkOut" min={f.checkIn} value={f.checkOut} onChange={change} /></label>
      <label>Guests<input type="number" min="1" name="guests" value={f.guests} onChange={change} /></label>
      <label>Rooms<input type="number" min="1" name="rooms" value={f.rooms} onChange={change} /></label>
      <button className="btn">Search</button>
    </form>
  );
}
