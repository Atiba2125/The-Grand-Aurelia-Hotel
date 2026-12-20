const { Hotel, Room, Review } = require("../models");
const { httpError, notify, escapeRegex, parseDate, availableRooms } = require("../utils");

const splitList = (v) => (Array.isArray(v) ? v : String(v || "").split(",").map((s) => s.trim()).filter(Boolean));
const hotelFields = (b) => ({
  name: b.name,
  description: b.description,
  address: b.address,
  city: b.city,
  country: b.country,
  starRating: b.starRating,
  images: splitList(b.images),
  amenities: splitList(b.amenities),
});

// ---------- Public ----------
// Search + filters + availability + pagination
exports.list = async (req, res) => {
  const { city, checkIn, checkOut, minPrice, maxPrice, rating, amenities, sort } = req.query;
  const guests = Number(req.query.guests) || 1;
  const rooms = Number(req.query.rooms) || 1;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 9;

  let from, to;
  if (checkIn || checkOut) {
    from = parseDate(checkIn);
    to = parseDate(checkOut);
    if (!from || !to) throw httpError(400, "Please give valid check-in and check-out dates");
    if (to <= from) throw httpError(400, "Check-out must be after check-in");
  }

  const filter = { status: "approved" };
  if (city) {
    const rx = new RegExp(escapeRegex(city), "i");
    filter.$or = [{ city: rx }, { country: rx }, { name: rx }];
  }
  if (rating) filter.averageRating = { $gte: Number(rating) };
  if (amenities) filter.amenities = { $all: amenities.split(",") };

  const hotels = await Hotel.find(filter).lean();
  const result = [];
  for (const hotel of hotels) {
    const hotelRooms = await Room.find({ hotelId: hotel._id, isActive: true });
    const prices = [];
    for (const room of hotelRooms) {
      if (room.maxGuests * rooms < guests || room.totalRooms < rooms) continue;
      if (from && (await availableRooms(room, from, to)) < rooms) continue;
      prices.push(room.pricePerNight);
    }
    if (!prices.length) continue;
    const startingPrice = Math.min(...prices);
    if (minPrice && startingPrice < Number(minPrice)) continue;
    if (maxPrice && startingPrice > Number(maxPrice)) continue;
    result.push({ ...hotel, startingPrice });
  }

  if (sort === "price_asc") result.sort((a, b) => a.startingPrice - b.startingPrice);
  else if (sort === "price_desc") result.sort((a, b) => b.startingPrice - a.startingPrice);
  else if (sort === "rating") result.sort((a, b) => b.averageRating - a.averageRating);

  res.json({
    total: result.length,
    page,
    pages: Math.ceil(result.length / limit) || 1,
    hotels: result.slice((page - 1) * limit, page * limit),
  });
};

exports.featured = async (req, res) => {
  const hotels = await Hotel.find({ status: "approved" }).sort({ averageRating: -1 }).limit(6);
  res.json({ hotels });
};

exports.getOne = async (req, res) => {
  const hotel = await Hotel.findById(req.params.id).populate("ownerId", "name");
  if (!hotel) throw httpError(404, "Hotel not found");
  if (hotel.status !== "approved") {
    // only owner or admin can see hotels that are not public yet
    const u = req.user;
    const allowed = u && (u.role === "admin" || String(hotel.ownerId._id) === String(u._id));
    if (!allowed) throw httpError(404, "Hotel not found");
  }
  res.json({ hotel });
};

exports.reviews = async (req, res) => {
  const reviews = await Review.find({ hotelId: req.params.hotelId }).populate("userId", "name").sort("-createdAt");
  res.json({ reviews });
};

// ---------- Owner ----------
exports.create = async (req, res) => {
  const hotel = await Hotel.create({ ...hotelFields(req.body), ownerId: req.user._id, status: "pending" });
  res.status(201).json({ hotel });
};

const getOwnHotel = async (req) => {
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel) throw httpError(404, "Hotel not found");
  if (req.user.role !== "admin" && String(hotel.ownerId) !== String(req.user._id))
    throw httpError(403, "This is not your hotel");
  return hotel;
};
exports.getOwnHotel = getOwnHotel;

exports.update = async (req, res) => {
  const hotel = await getOwnHotel(req);
  Object.assign(hotel, hotelFields(req.body));
  // after an edit the hotel needs approval again
  if (req.user.role === "owner") hotel.status = "pending";
  await hotel.save();
  res.json({ hotel });
};

exports.remove = async (req, res) => {
  const hotel = await getOwnHotel(req);
  await Room.deleteMany({ hotelId: hotel._id });
  await hotel.deleteOne();
  res.json({ message: "Hotel deleted" });
};

exports.myHotels = async (req, res) => {
  res.json({ hotels: await Hotel.find({ ownerId: req.user._id }).sort("-createdAt") });
};

// ---------- Admin ----------
exports.adminList = async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  res.json({ hotels: await Hotel.find(filter).populate("ownerId", "name email").sort("-createdAt") });
};

exports.pending = async (req, res) => {
  res.json({ hotels: await Hotel.find({ status: "pending" }).populate("ownerId", "name email") });
};

const setStatus = (status) => async (req, res) => {
  const hotel = await Hotel.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!hotel) throw httpError(404, "Hotel not found");
  await notify(hotel.ownerId, `Hotel ${status}`, `Your hotel "${hotel.name}" was ${status} by admin.`, "hotel");
  res.json({ hotel });
};
exports.approve = setStatus("approved");
exports.reject = setStatus("rejected");
exports.suspend = setStatus("suspended");
