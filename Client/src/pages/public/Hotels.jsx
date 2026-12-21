import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";
import { useSite } from "../../hooks/SiteContext";
import SearchBar from "../../components/hotel/SearchBar";
import HotelCard from "../../components/hotel/HotelCard";

const AMENITIES = ["WiFi", "Pool", "Spa", "Parking", "Restaurant"];

export default function Hotels() {
  const { site } = useSite();
  const categories = ["All", ...(site.roomCategories?.length ? site.roomCategories : ["Single", "Standard", "Deluxe", "Suite", "Villa"])];
  const currency = site.currency || "PKR";
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState("rooms");
  const [data, setData] = useState({ hotels: [], total: 0, pages: 1 });
  const [rooms, setRooms] = useState([]);
  const [category, setCategory] = useState("All");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const query = params.toString();
  useEffect(() => {
    setLoading(true);
    setError("");
    const roomParams = new URLSearchParams(params);
    if (params.get("city")) roomParams.set("q", params.get("city"));
    if (category !== "All") roomParams.set("category", category);

    Promise.all([
      api.get("/hotels?" + query),
      api.get("/rooms?" + roomParams.toString()),
    ])
      .then(([hRes, rRes]) => {
        setData(hRes.data);
        setRooms(rRes.data.rooms || []);
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [query, category]);

  const setFilter = (name, value) => {
    const p = new URLSearchParams(params);
    value ? p.set(name, value) : p.delete(name);
    if (name !== "page") p.delete("page");
    setParams(p);
  };
  const toggleAmenity = (a) => {
    const list = (params.get("amenities") || "").split(",").filter(Boolean);
    setFilter("amenities", (list.includes(a) ? list.filter((x) => x !== a) : [...list, a]).join(","));
  };
  const page = Number(params.get("page") || 1);
  const bookingQs = `?${new URLSearchParams({ checkIn: params.get("checkIn") || "", checkOut: params.get("checkOut") || "", guests: params.get("guests") || 2, rooms: params.get("rooms") || 1 })}`;

  return (
    <>
      <SearchBar key={query} initial={Object.fromEntries(params)} />

      <div className="tabs" style={{ marginTop: 22 }}>
        <button className={"tab " + (view === "rooms" ? "active" : "")} onClick={() => setView("rooms")}>Available Rooms ({rooms.length})</button>
        <button className={"tab " + (view === "hotels" ? "active" : "")} onClick={() => setView("hotels")}>Hotel Wings &amp; Properties ({data.total})</button>
      </div>

      <div className="cols">
        <aside className="box">
          <h3>Filter &amp; Sort</h3>
          {view === "rooms" && (
            <label>Room Category
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          )}
          <label>Min Price ({currency})<input type="number" value={params.get("minPrice") || ""} onChange={(e) => setFilter("minPrice", e.target.value)} /></label>
          <label>Max Price ({currency})<input type="number" value={params.get("maxPrice") || ""} onChange={(e) => setFilter("maxPrice", e.target.value)} /></label>
          <label>Sort By
            <select value={params.get("sort") || ""} onChange={(e) => setFilter("sort", e.target.value)}>
              <option value="">Default</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value={view === "rooms" ? "guests" : "rating"}>{view === "rooms" ? "Guest Capacity" : "Top Rated"}</option>
            </select>
          </label>
          {view === "hotels" && (
            <>
              <b>Facilities</b>
              {AMENITIES.map((a) => (
                <label key={a} className="chk" style={{ marginTop: 6 }}>
                  <input type="checkbox" checked={(params.get("amenities") || "").split(",").includes(a)} onChange={() => toggleAmenity(a)} /> {a}
                </label>
              ))}
            </>
          )}
        </aside>

        <section>
          {error && <div className="error">{error}</div>}
          {loading ? (
            <div className="grid">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" />)}</div>
          ) : view === "rooms" ? (
            <>
              <div className="grid">
                {rooms.map((r) => (
                  <Link key={r._id} to={`/rooms/${r._id}${bookingQs}`} className="card">
                    <div className="card-img">
                      <img src={r.images?.[0] || "https://placehold.co/800x600?text=Suite"} alt={r.roomName} />
                      <span className="badge">{r.roomType}</span>
                    </div>
                    <div className="card-body">
                      <div className="price">{currency} {r.pricePerNight.toLocaleString()} / Night</div>
                      <h3>{r.roomName}</h3>
                      <p className="muted">{r.hotelId?.name} ({r.hotelId?.city})</p>
                      <p className="muted">Max {r.maxGuests} guests • {r.beds} bed(s) • {r.available} available</p>
                      <div className="line" />
                      <div className="card-foot">
                        <span className="muted">{(r.amenities || []).slice(0, 3).join(", ")}</span>
                        <span className="more">Book Now →</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {!rooms.length && <p className="muted">No rooms match your filters.</p>}
            </>
          ) : (
            <>
              <div className="grid">
                {data.hotels.map((h) => <HotelCard key={h._id} hotel={h} query={bookingQs} />)}
              </div>
              <div className="row" style={{ justifyContent: "center", marginTop: 20 }}>
                <button className="btn small gray" disabled={page <= 1} onClick={() => setFilter("page", page - 1)}>Previous</button>
                <span>Page {page} of {data.pages}</span>
                <button className="btn small gray" disabled={page >= data.pages} onClick={() => setFilter("page", page + 1)}>Next</button>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
