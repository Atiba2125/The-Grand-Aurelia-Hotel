const router = require("express").Router();
const { protect, allow, optionalAuth } = require("../middleware");
const upload = require("../middleware/upload");
const auth = require("../controllers/authController");
const hotel = require("../controllers/hotelController");
const room = require("../controllers/roomController");
const booking = require("../controllers/bookingController");
const misc = require("../controllers/miscController");
const ops = require("../controllers/opsController");
const adminCtrl = require("../controllers/adminController");
const recCtrl = require("../controllers/receptionController");
const hkCtrl = require("../controllers/housekeepingController");
const staffCtrl = require("../controllers/staffController");
const custCtrl = require("../controllers/customerController");
const { runReminders } = require("../jobs/reminders");

const owner = [protect, allow("owner")];
const admin = [protect, allow("admin")];
const customer = [protect, allow("customer")];
const reception = [protect, allow("receptionist", "admin")];
const hk = [protect, allow("housekeeping", "admin")];
const staff = [protect, allow("staff", "admin")];
const team = [protect, allow("admin", "staff", "housekeeping", "receptionist")];

// File Upload (images only -> /uploads/filename)
router.post("/upload", protect, upload.array("images", 6), (req, res) => {
  const urls = (req.files || []).map((f) => `/uploads/${f.filename}`);
  res.status(201).json({ urls });
});

// Auth
router.post("/auth/register", auth.register);
router.get("/auth/verify-email/:token", auth.verifyEmail);
router.post("/auth/login", auth.login);
router.post("/auth/logout", protect, auth.logout);
router.get("/auth/me", protect, auth.me);
router.put("/auth/profile", protect, auth.updateProfile);
router.put("/auth/change-password", protect, auth.changePassword);
router.post("/auth/forgot-password", auth.forgotPassword);
router.post("/auth/reset-password", auth.resetPassword);

// Public rooms explorer, coupons & hotel services
router.get("/rooms", custCtrl.publicRooms);
router.get("/coupons/:code", custCtrl.validateCoupon);
router.get("/services", custCtrl.publicServices);

// Hotels (public)
router.get("/hotels", hotel.list);
router.get("/hotels/featured", hotel.featured);
router.get("/hotels/:id", optionalAuth, hotel.getOne);
router.get("/hotels/:hotelId/reviews", hotel.reviews);
// Hotels (owner)
router.get("/owner/hotels", owner, hotel.myHotels);
router.post("/hotels", owner, hotel.create);
router.put("/hotels/:id", protect, allow("owner", "admin"), hotel.update);
router.delete("/hotels/:id", protect, allow("owner", "admin"), hotel.remove);
// Hotels (admin)
router.get("/admin/hotels", admin, hotel.adminList);
router.get("/admin/hotels/pending", admin, hotel.pending);
router.patch("/admin/hotels/:id/approve", admin, hotel.approve);
router.patch("/admin/hotels/:id/reject", admin, hotel.reject);
router.patch("/admin/hotels/:id/suspend", admin, hotel.suspend);

// Rooms
router.post("/hotels/:hotelId/rooms", owner, room.create);
router.get("/hotels/:hotelId/rooms", optionalAuth, room.listByHotel);
router.get("/rooms/:id", room.getOne);
router.put("/rooms/:id", owner, room.update);
router.delete("/rooms/:id", owner, room.deactivate);
router.get("/rooms/:id/availability", room.availability);

// Bookings
router.post("/bookings", customer, booking.create);
router.get("/bookings/my-bookings", protect, booking.myBookings);
router.get("/bookings/:id", protect, booking.getOne);
router.patch("/bookings/:id/cancel", protect, booking.cancel);
router.post("/bookings/:id/pay-online", customer, custCtrl.payOnline);
router.get("/bookings/:id/invoice", protect, booking.invoice);
router.get("/owner/bookings", owner, booking.ownerBookings);
router.patch("/owner/bookings/:id/status", owner, booking.ownerStatus);
router.get("/admin/bookings", admin, booking.adminBookings);

// Reviews
router.get("/reviews", custCtrl.publicReviews);
router.get("/reviews/my-reviews", customer, custCtrl.myReviews);
router.post("/reviews", customer, misc.createReview);
router.put("/reviews/:id", customer, misc.updateReview);
router.delete("/reviews/:id", protect, misc.deleteReview);
router.get("/admin/reviews", admin, misc.adminReviews);

// Customer Services & Notifications
router.get("/customer/service-requests", customer, custCtrl.myServiceRequests);
router.post("/customer/service-requests", customer, custCtrl.submitServiceRequest);
router.get("/customer/notifications", customer, custCtrl.customerNotifications);

// Wishlist
router.get("/wishlist", customer, misc.getWishlist);
router.post("/wishlist/:hotelId", customer, misc.addWishlist);
router.delete("/wishlist/:hotelId", customer, misc.removeWishlist);

// Notifications
router.get("/notifications", protect, misc.getNotifications);
router.patch("/notifications/read-all", protect, misc.readAll);

// Dashboards and admin
router.get("/owner/dashboard", owner, misc.ownerDashboard);
router.get("/admin/dashboard", admin, misc.adminDashboard);
router.get("/admin/overview", admin, adminCtrl.overview);
router.get("/admin/users", admin, misc.adminUsers);
router.post("/admin/users", admin, adminCtrl.createUser);
router.put("/admin/users/:id", admin, adminCtrl.updateUser);
router.delete("/admin/users/:id", admin, adminCtrl.deleteUser);
router.patch("/admin/users/:id/status", admin, misc.userStatus);
router.post("/admin/hotels", admin, adminCtrl.createHotel);
router.put("/admin/hotels/:id", admin, adminCtrl.updateHotel);
router.get("/admin/rooms", admin, adminCtrl.listRooms);
router.post("/admin/rooms", admin, adminCtrl.createRoom);
router.put("/admin/rooms/:id", admin, adminCtrl.updateRoom);
router.delete("/admin/rooms/:id", admin, adminCtrl.deleteRoom);
router.patch("/admin/rooms/:id/inspect", admin, adminCtrl.inspectRoom);
router.post("/admin/bookings", admin, adminCtrl.createBooking);
router.patch("/admin/bookings/:id", admin, adminCtrl.updateBooking);
router.get("/admin/reception-overview", admin, adminCtrl.receptionManagement);
router.get("/admin/staff-overview", admin, adminCtrl.staffOverview);
router.post("/admin/leaves", admin, adminCtrl.createLeave);
router.patch("/admin/leaves/:id", admin, adminCtrl.updateLeave);
router.get("/admin/housekeeping-overview", admin, adminCtrl.housekeepingOverview);
router.get("/admin/finance", admin, adminCtrl.finance);
router.get("/admin/services", admin, adminCtrl.listServices);
router.post("/admin/services", admin, adminCtrl.createService);
router.put("/admin/services/:id", admin, adminCtrl.updateService);
router.delete("/admin/services/:id", admin, adminCtrl.deleteService);
router.patch("/admin/reviews/:id/reply", admin, adminCtrl.replyReview);
router.get("/admin/reports", admin, adminCtrl.reports);
router.get("/admin/notifications", admin, adminCtrl.listNotifications);
router.post("/admin/notifications", admin, adminCtrl.createNotification);
router.patch("/admin/notifications/:id/read", admin, adminCtrl.markNotificationRead);
router.get("/admin/settings", admin, adminCtrl.getSettings);
router.put("/admin/settings", admin, adminCtrl.updateSettings);
router.get("/admin/backup", admin, adminCtrl.backup);
router.post("/admin/restore", admin, adminCtrl.restore);
router.get("/admin/logs", admin, adminCtrl.logs);
router.post("/admin/send-reminders", admin, async (req, res) => res.json({ sent: await runReminders() }));

// Operations: Housekeeping, Receptionist, Staff
router.get("/housekeeping/rooms", team, ops.housekeepingRooms);
router.patch("/housekeeping/rooms/:id", protect, allow("admin", "housekeeping", "staff"), ops.updateRoomCleaning);
router.get("/reception/dashboard", reception, ops.receptionDashboard);
router.patch("/reception/bookings/:id/status", reception, ops.receptionBookingStatus);
router.get("/reception/overview", reception, recCtrl.overview);
router.get("/reception/bookings", reception, recCtrl.listBookings);
router.post("/reception/bookings", reception, recCtrl.createBooking);
router.patch("/reception/bookings/:id", reception, recCtrl.modifyBooking);
router.post("/reception/bookings/:id/checkin", reception, recCtrl.checkIn);
router.post("/reception/bookings/:id/extra-charge", reception, recCtrl.addExtraCharge);
router.post("/reception/bookings/:id/checkout", reception, recCtrl.checkOut);
router.get("/reception/guests", reception, recCtrl.listGuests);
router.post("/reception/guests", reception, recCtrl.createGuest);
router.put("/reception/guests/:id", reception, recCtrl.updateGuest);
router.patch("/reception/guests/:id/verify", reception, recCtrl.verifyGuest);
router.get("/reception/guests/:id/history", reception, recCtrl.guestHistory);
router.get("/reception/rooms", reception, recCtrl.roomStatusList);
router.post("/reception/rooms/:id/maintenance", reception, recCtrl.requestMaintenance);
router.post("/reception/rooms/:id/cleaning", reception, recCtrl.requestCleaning);
router.get("/reception/payments", reception, recCtrl.listPayments);
router.patch("/reception/payments/:id", reception, recCtrl.processPayment);
router.post("/reception/payments/:id/request-refund", reception, recCtrl.requestRefund);
router.get("/reception/requests", reception, recCtrl.listRequests);
router.post("/reception/requests", reception, recCtrl.createRequest);
router.patch("/reception/requests/:id", reception, recCtrl.updateRequestStatus);
router.post("/reception/notify-guest", reception, recCtrl.sendGuestNotification);
router.get("/reception/notifications", reception, recCtrl.listNotifications);

// Housekeeping Panel (9 modules)
router.get("/hk/overview", hk, hkCtrl.overview);
router.get("/hk/rooms", hk, hkCtrl.listRooms);
router.patch("/hk/rooms/:id", hk, hkCtrl.updateRoomStatus);
router.patch("/hk/rooms/:id/inspect", hk, hkCtrl.inspectRoom);
router.get("/hk/tasks", hk, hkCtrl.listTasks);
router.patch("/hk/tasks/:id", hk, hkCtrl.updateTask);
router.get("/hk/maintenance", hk, hkCtrl.listMaintenance);
router.post("/hk/maintenance", hk, hkCtrl.createMaintenance);
router.get("/hk/inventory", hk, hkCtrl.inventory);
router.patch("/hk/inventory/:id/low-stock", hk, hkCtrl.reportLowStock);
router.post("/hk/inventory/requests", hk, hkCtrl.createSupplyRequest);
router.get("/hk/guest-requests", hk, hkCtrl.listGuestRequests);
router.patch("/hk/guest-requests/:id", hk, hkCtrl.updateGuestRequest);
router.get("/hk/notifications", hk, hkCtrl.notifications);

// Staff Panel (8 modules)
router.get("/staff/overview", staff, staffCtrl.overview);
router.get("/staff/tasks", staff, staffCtrl.listTasks);
router.patch("/staff/tasks/:id", staff, staffCtrl.updateTask);
router.get("/staff/guest-requests", staff, staffCtrl.listGuestRequests);
router.patch("/staff/guest-requests/:id", staff, staffCtrl.updateGuestRequest);
router.get("/staff/room-service", staff, staffCtrl.listOrders);
router.post("/staff/room-service", staff, staffCtrl.createOrder);
router.patch("/staff/room-service/:id", staff, staffCtrl.updateOrder);
router.get("/staff/maintenance", staff, staffCtrl.listMaintenance);
router.post("/staff/maintenance", staff, staffCtrl.createMaintenance);
router.patch("/staff/maintenance/:id", staff, staffCtrl.updateMaintenance);
router.get("/staff/attendance", staff, staffCtrl.attendanceOverview);
router.post("/staff/attendance/checkin", staff, staffCtrl.dutyCheckIn);
router.post("/staff/attendance/checkout", staff, staffCtrl.dutyCheckOut);
router.post("/staff/leaves", staff, staffCtrl.submitLeave);
router.get("/staff/notifications", staff, staffCtrl.notifications);

router.get("/tasks", team, ops.listTasks);
router.post("/tasks", team, ops.createTask);
router.patch("/tasks/:id", team, ops.updateTask);
router.delete("/tasks/:id", protect, allow("admin", "staff"), ops.deleteTask);

module.exports = router;
