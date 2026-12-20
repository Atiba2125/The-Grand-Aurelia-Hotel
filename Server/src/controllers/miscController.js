const { Review, Booking, Hotel, Wishlist, Notification, User, ActivityLog } = require("../models");
const { httpError } = require("../utils");
const logAct = (req, module, action, details = "") =>
  ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module, action, details });

// ---------- Reviews ----------
const updateHotelRating = async (hotelId) => {
  const reviews = await Review.find({ hotelId });
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  await Hotel.findByIdAndUpdate(hotelId, {
    reviewCount: reviews.length,
    averageRating: reviews.length ? Math.round((total / reviews.length) * 10) / 10 : 0,
  });
};

exports.createReview = async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking || String(booking.userId) !== String(req.user._id)) throw httpError(403, "This is not your booking");
  if (booking.bookingStatus !== "completed") throw httpError(400, "You can review only after a completed stay");
  if (await Review.findOne({ bookingId })) throw httpError(400, "You already reviewed this booking");
  const review = await Review.create({ userId: req.user._id, hotelId: booking.hotelId, bookingId, rating, comment });
  await updateHotelRating(booking.hotelId);
  await logAct(req, "Reviews", "Submitted review", `${rating} stars`);
  res.status(201).json({ review });
};

exports.updateReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review || String(review.userId) !== String(req.user._id)) throw httpError(403, "This is not your review");
  if (req.body.rating) review.rating = req.body.rating;
  if (req.body.comment !== undefined) review.comment = req.body.comment;
  await review.save();
  await updateHotelRating(review.hotelId);
  await logAct(req, "Reviews", "Updated review", `${review.rating} stars`);
  res.json({ review });
};

exports.deleteReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw httpError(404, "Review not found");
  if (req.user.role !== "admin" && String(review.userId) !== String(req.user._id)) throw httpError(403, "Not allowed");
  await review.deleteOne();
  await updateHotelRating(review.hotelId);
  await logAct(req, "Reviews", "Deleted review", review.comment?.slice(0, 40) || "");
  res.json({ message: "Review deleted" });
};

exports.adminReviews = async (req, res) => {
  const reviews = await Review.find().populate("userId", "name").populate("hotelId", "name").sort("-createdAt");
  res.json({ reviews });
};

// ---------- Wishlist ----------
exports.getWishlist = async (req, res) => {
  const list = await Wishlist.findOne({ userId: req.user._id }).populate("hotels");
  res.json({ hotels: list ? list.hotels : [] });
};

exports.addWishlist = async (req, res) => {
  await Wishlist.findOneAndUpdate({ userId: req.user._id }, { $addToSet: { hotels: req.params.hotelId } }, { upsert: true });
  res.json({ message: "Added to wishlist" });
};

exports.removeWishlist = async (req, res) => {
  await Wishlist.findOneAndUpdate({ userId: req.user._id }, { $pull: { hotels: req.params.hotelId } });
  res.json({ message: "Removed from wishlist" });
};

// ---------- Notifications ----------
exports.getNotifications = async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id }).sort("-createdAt").limit(50);
  res.json({ notifications });
};

exports.readAll = async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
  res.json({ message: "Marked as read" });
};

// ---------- Owner dashboard ----------
exports.ownerDashboard = async (req, res) => {
  const hotels = await Hotel.find({ ownerId: req.user._id });
  const hotelIds = hotels.map((h) => h._id);
  const bookings = await Booking.find({ hotelId: { $in: hotelIds } }).populate("hotelId", "name").sort("-createdAt");
  const revenue = bookings
    .filter((b) => ["confirmed", "completed"].includes(b.bookingStatus))
    .reduce((sum, b) => sum + b.totalAmount, 0);
  res.json({
    hotels: hotels.length,
    approvedHotels: hotels.filter((h) => h.status === "approved").length,
    bookings: bookings.length,
    activeBookings: bookings.filter((b) => b.bookingStatus === "confirmed").length,
    revenue,
    recentBookings: bookings.slice(0, 5),
  });
};

// ---------- Admin ----------
exports.adminDashboard = async (req, res) => {
  const bookings = await Booking.find();
  res.json({
    customers: await User.countDocuments({ role: "customer" }),
    employees: await User.countDocuments({ role: { $in: ["receptionist", "staff", "housekeeping"] } }),
    hotels: await Hotel.countDocuments(),
    pendingHotels: await Hotel.countDocuments({ status: "pending" }),
    bookings: bookings.length,
    revenue: bookings.filter((b) => ["confirmed", "completed"].includes(b.bookingStatus)).reduce((s, b) => s + b.totalAmount, 0),
  });
};

exports.adminUsers = async (req, res) => {
  const filter = req.query.role && req.query.role !== "admin" ? { role: req.query.role } : { role: { $ne: "admin" } };
  res.json({ users: await User.find(filter).select("-passwordHash").sort("-createdAt") });
};

exports.userStatus = async (req, res) => {
  const { status } = req.body;
  if (!["active", "suspended"].includes(status)) throw httpError(400, "Status must be active or suspended");
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, "User not found");
  if (user.role === "admin") throw httpError(400, "Cannot change an admin");
  user.accountStatus = status;
  await user.save();
  await logAct(req, "Users", `Account ${status}`, `${user.name} (${user.role})`);
  res.json({ message: `User ${status}` });
};
