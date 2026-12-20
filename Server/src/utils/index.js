const { Booking, Notification } = require("../models");

exports.httpError = (status, message) => Object.assign(new Error(message), { status });

exports.notify = (userId, title, message, type = "info") =>
  userId ? Notification.create({ userId, title, message, type }) : Promise.resolve(null);

exports.escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Dates like "2026-01-05" -> Date (UTC midnight). Returns null if invalid.
exports.parseDate = (value) => {
  const d = new Date(value);
  return isNaN(d) ? null : d;
};

exports.nightsBetween = (checkIn, checkOut) => Math.round((checkOut - checkIn) / 86400000);

/*
  Availability logic (SRS section 9):
  Overlap: existing.checkIn < requested.checkOut AND existing.checkOut > requested.checkIn
  For every night, available = totalRooms - sum(roomsBooked of bookings covering that night).
  Result = minimum availability over all nights.
*/
exports.availableRooms = async (room, checkIn, checkOut) => {
  const now = new Date();
  const bookings = await Booking.find({
    roomId: room._id,
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
    $or: [{ bookingStatus: { $in: ["confirmed", "checked_in"] } }, { bookingStatus: "pending", expiresAt: { $gt: now } }],
  });
  let min = room.totalRooms;
  for (let night = new Date(checkIn); night < checkOut; night = new Date(night.getTime() + 86400000)) {
    let occupied = 0;
    for (const b of bookings) if (b.checkIn <= night && b.checkOut > night) occupied += b.roomsBooked;
    min = Math.min(min, room.totalRooms - occupied);
  }
  return Math.max(min, 0);
};
