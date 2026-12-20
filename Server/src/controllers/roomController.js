const { Room, Hotel } = require("../models");
const { httpError, parseDate, availableRooms } = require("../utils");

const splitList = (v) => (Array.isArray(v) ? v : String(v || "").split(",").map((s) => s.trim()).filter(Boolean));

const roomFields = (b) => ({
  roomName: b.roomName,
  roomType: b.roomType,
  description: b.description,
  pricePerNight: b.pricePerNight,
  totalRooms: b.totalRooms,
  maxGuests: b.maxGuests,
  beds: b.beds,
  amenities: splitList(b.amenities),
  images: splitList(b.images),
  isActive: b.isActive === undefined ? true : b.isActive,
});

// Admin or hotel owner
const checkHotelOwner = async (hotelId, user) => {
  const hotel = await Hotel.findById(hotelId);
  if (!hotel) throw httpError(404, "Hotel not found");
  if (user.role !== "admin" && String(hotel.ownerId) !== String(user._id)) throw httpError(403, "This is not your hotel");
  return hotel;
};

exports.create = async (req, res) => {
  await checkHotelOwner(req.params.hotelId, req.user);
  const room = await Room.create({ ...roomFields(req.body), hotelId: req.params.hotelId });
  res.status(201).json({ room });
};

// Public sees only active rooms. Admin can pass ?all=true to see inactive too.
exports.listByHotel = async (req, res) => {
  const filter = { hotelId: req.params.hotelId };
  const hotel = await Hotel.findById(req.params.hotelId);
  const canSeeAll = req.user && (req.user.role === "admin" || (hotel && String(hotel.ownerId) === String(req.user._id)));
  if (!(canSeeAll && req.query.all)) filter.isActive = true;
  res.json({ rooms: await Room.find(filter) });
};

exports.getOne = async (req, res) => {
  const room = await Room.findById(req.params.id).populate("hotelId", "name city country address policies starRating averageRating");
  if (!room) throw httpError(404, "Room not found");
  res.json({ room });
};

const getOwnRoom = async (req) => {
  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  await checkHotelOwner(room.hotelId, req.user);
  return room;
};

exports.update = async (req, res) => {
  const room = await getOwnRoom(req);
  Object.assign(room, roomFields(req.body));
  await room.save();
  res.json({ room });
};

// "Delete" only deactivates the room so old bookings stay valid
exports.deactivate = async (req, res) => {
  const room = await getOwnRoom(req);
  room.isActive = false;
  await room.save();
  res.json({ room });
};

exports.availability = async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  const checkIn = parseDate(req.query.checkIn);
  const checkOut = parseDate(req.query.checkOut);
  if (!checkIn || !checkOut || checkOut <= checkIn) throw httpError(400, "Check-out must be after check-in");
  res.json({ available: room.isActive ? await availableRooms(room, checkIn, checkOut) : 0 });
};
