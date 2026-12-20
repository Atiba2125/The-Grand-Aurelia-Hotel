// Run with: npm run seed  (clears the database and adds demo data for The Grand Aurelia Hotel)
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const {
  User, Hotel, Room, Booking, Review, Wishlist, Notification,
  Task, Service, LeaveRequest, Setting, ActivityLog, GuestRequest, Supply, SupplyRequest, RoomServiceOrder, Attendance,
} = require("./models");

const img = (id) => `https://images.unsplash.com/${id}?w=800`;
const day = (n) => new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z").getTime() + n * 86400000;

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  for (const m of [User, Hotel, Room, Booking, Review, Wishlist, Notification, Task, Service, LeaveRequest, Setting, ActivityLog, GuestRequest, Supply, SupplyRequest, RoomServiceOrder, Attendance]) {
    await m.deleteMany();
  }

  const passwordHash = await bcrypt.hash("123456", 10);
  const u = (name, email, role, phone, extra = {}) => ({ name, email, role, phone, passwordHash, isVerified: true, ...extra });
  const [admin, staff1, staff2, hk1, hk2, rec1, ali, sara, bilal] = await User.create([
    u("Admin", "admin@grandaurelia.com", "admin", "+92 300 0000000", { department: "Management", shift: "Morning" }),
    u("Usman Tariq", "staff@grandaurelia.com", "staff", "+92 300 6666666", { department: "Maintenance", shift: "Morning", attendanceStatus: "present" }),
    u("Kamran Ali", "staff2@grandaurelia.com", "staff", "+92 300 6666667", { department: "Concierge", shift: "Evening", attendanceStatus: "present" }),
    u("Ayesha Bibi", "housekeeping@grandaurelia.com", "housekeeping", "+92 300 7777777", { department: "Housekeeping", shift: "Morning", attendanceStatus: "present" }),
    u("Zainab Noor", "housekeeping2@grandaurelia.com", "housekeeping", "+92 300 7777778", { department: "Housekeeping", shift: "Evening", attendanceStatus: "late" }),
    u("Hina Malik", "receptionist@grandaurelia.com", "receptionist", "+92 300 8888888", { department: "Front Office", shift: "Morning", attendanceStatus: "present" }),
    u("Ali Khan", "customer@grandaurelia.com", "customer", "+92 300 3333333", { cnicOrPassport: "35202-1234567-1" }),
    u("Sara Ahmed", "sara@grandaurelia.com", "customer", "+92 300 4444444", { cnicOrPassport: "42101-7654321-2" }),
    u("Bilal Raza", "bilal@grandaurelia.com", "customer", "+92 300 5555555", { cnicOrPassport: "61101-9876543-3" }),
  ]);

  const h = (owner, name, city, country, address, description, image, amenities, starRating, status = "approved") =>
    ({ ownerId: owner._id, name, city, country, address, description, images: [img(image)], amenities, starRating, status, policies: "Check-in 2:00 PM | Check-out 12:00 PM | Free cancellation 48h prior." });
  const hotels = await Hotel.create([
    h(admin, "The Grand Aurelia — Lahore", "Lahore", "Pakistan", "Main Boulevard, Gulberg III", "Our flagship 5-star luxury hotel with fine dining, rooftop pool and royal suites.", "photo-1566073771259-6a8506099945", ["WiFi", "Pool", "Spa", "Parking", "Restaurant"], 5),
    h(admin, "The Grand Aurelia — Islamabad", "Islamabad", "Pakistan", "F-6 Margalla Road", "Serene mountain-view luxury rooms overlooking the Margalla Hills.", "photo-1542314831-068cd1dbfeeb", ["WiFi", "Spa", "Restaurant", "Parking"], 5),
    h(admin, "The Grand Aurelia — Karachi", "Karachi", "Pakistan", "Clifton Beach Avenue", "Oceanfront suites with private dining and sunset views.", "photo-1520250497591-112f2f40a3f4", ["WiFi", "Pool", "Restaurant", "Parking"], 5),
    h(admin, "The Grand Aurelia — Dubai", "Dubai", "UAE", "Sheikh Zayed Road", "Signature international wing in downtown Dubai.", "photo-1564501049412-61c2a3083791", ["WiFi", "Pool", "Spa", "Restaurant"], 5),
  ]);

  const r = (hotel, roomNumber, roomName, roomType, pricePerNight, totalRooms, maxGuests, beds, amenities, description, cleaningStatus = "clean", inspectionStatus = "approved", housekeepingNote = "") =>
    ({ hotelId: hotel._id, roomNumber, roomName, roomType, pricePerNight, totalRooms, maxGuests, beds, amenities, description, cleaningStatus, inspectionStatus, housekeepingNote, images: [img("photo-1631049307264-da0ec9d70304")] });
  const rooms = await Room.create([
    r(hotels[0], "204", "Aurelia Deluxe Room", "Deluxe", 22000, 6, 2, 1, ["AC", "Smart TV", "Minibar", "WiFi"], "Spacious king room with Gulberg skyline view.", "occupied", "approved", "Occupied by Ali Khan"),
    r(hotels[0], "301", "Royal Family Suite", "Suite", 45000, 3, 5, 3, ["AC", "Smart TV", "Lounge", "Bathtub"], "Two-bedroom luxury suite for families.", "dirty", "pending", "Guest checked out today"),
    r(hotels[0], "501", "Presidential Penthouse", "Suite", 85000, 1, 4, 2, ["Private Terrace", "Jacuzzi", "Butler"], "Signature penthouse suite.", "clean", "pending", "Cleaned — waiting for inspection"),
    r(hotels[1], "108", "Margalla View Room", "Deluxe", 26000, 5, 2, 1, ["Heater", "AC", "Balcony"], "Panoramic hill views from private balcony.", "maintenance", "pending", "AC thermostat inspection"),
    r(hotels[2], "402", "Oceanfront Villa", "Villa", 55000, 3, 6, 3, ["Private Pool", "AC", "Ocean View"], "Exclusive seaside luxury villa.", "cleaning", "pending", "Changing linens"),
    r(hotels[3], "605", "Skyline Executive Suite", "Suite", 62000, 4, 3, 2, ["AC", "Lounge", "Spa Access"], "Modern luxury suite in Dubai.", "clean", "approved", "Ready for guest"),
  ]);

  let n = 1;
  const booking = (user, room, hotel, from, to, roomsBooked, guests, bookingStatus, paymentStatus, paymentMethod = "cash_on_arrival", refundStatus = "none", extra = {}) => {
    const nights = (to - from) / 86400000;
    const subtotal = nights * room.pricePerNight * roomsBooked;
    const taxes = Math.round(subtotal * 10) / 100;
    const extraCharges = extra.extraCharges || [];
    const extraChargesTotal = extraCharges.reduce((s, c) => s + c.amount, 0);
    return {
      bookingReference: "GA" + String(n++).padStart(4, "0"),
      userId: user._id, hotelId: hotel._id, roomId: room._id,
      checkIn: new Date(from), checkOut: new Date(to), guests, roomsBooked,
      guestDetails: { name: user.name, email: user.email, phone: user.phone, cnicOrPassport: user.cnicOrPassport || "" },
      totalNights: nights, pricePerNight: room.pricePerNight, subtotal, taxes, totalAmount: subtotal + taxes,
      currency: "PKR", extraCharges, extraChargesTotal, finalBill: subtotal + taxes + extraChargesTotal,
      bookingStatus, paymentStatus, paymentMethod, refundStatus, ...extra,
    };
  };
  const bookings = await Booking.create([
    booking(ali, rooms[0], hotels[0], day(-14), day(-12), 1, 2, "completed", "paid", "online"),
    booking(sara, rooms[3], hotels[1], day(-8), day(-6), 1, 2, "completed", "paid", "cash_on_arrival"),
    booking(ali, rooms[0], hotels[0], day(-2), day(0), 1, 2, "checked_in", "pending", "cash_on_arrival", "none", { assignedRoomNumber: "204", cnicVerified: true, securityDeposit: 10000, checkedInAt: new Date(day(-2)), extraCharges: [{ label: "Aurelia Fine Dining Dinner", amount: 6500 }] }),
    booking(sara, rooms[1], hotels[0], day(0), day(3), 1, 3, "confirmed", "paid", "online"),
    booking(bilal, rooms[4], hotels[2], day(0), day(2), 1, 4, "pending", "pending", "cash_on_arrival"),
    booking(bilal, rooms[5], hotels[3], day(10), day(12), 1, 2, "cancelled", "paid", "online", "requested"),
  ]);

  const reviews = await Review.create([
    { userId: ali._id, hotelId: hotels[0]._id, bookingId: bookings[0]._id, rating: 5, comment: "World-class hospitality at The Grand Aurelia. Immaculate rooms!", adminReply: "Thank you Mr. Ali! We look forward to welcoming you again.", repliedAt: new Date() },
    { userId: sara._id, hotelId: hotels[1]._id, bookingId: bookings[1]._id, rating: 4, comment: "Beautiful Margalla views and very polite staff." },
  ]);
  for (const hotel of hotels) {
    const list = reviews.filter((x) => String(x.hotelId) === String(hotel._id));
    if (list.length) await Hotel.findByIdAndUpdate(hotel._id, { reviewCount: list.length, averageRating: list.reduce((s, x) => s + x.rating, 0) / list.length });
  }

  await Service.create([
    { name: "Aurelia Royal Buffet Dinner", category: "Restaurant", price: 5500, description: "Multi-cuisine gourmet buffet at the main dining hall." },
    { name: "Express Suit Press & Dry Clean", category: "Laundry", price: 1800, description: "Same-day laundry and garment care delivered to your room." },
    { name: "24/7 In-Room Gourmet Dining", category: "Room Service", price: 3200, description: "Freshly cooked chef specials served directly in your suite." },
    { name: "Aurelia Luxury Spa & Sauna", category: "Spa & Gym", price: 7500, description: "60-minute aromatherapy massage and full fitness center access." },
    { name: "Chauffeur Airport Transfer", category: "Airport Pickup", price: 6000, description: "Private luxury sedan pickup and drop-off from airport." },
  ]);

  await Task.create([
    { title: "Inspect AC Thermostat", description: "Margalla View Room cooling check before guest arrival.", roomId: rooms[3]._id, hotelId: hotels[1]._id, assignedTo: staff1._id, assignedRole: "staff", priority: "high", isUrgent: true, deadline: new Date(day(1)), status: "in_progress", createdBy: admin._id },
    { title: "VIP Welcome Arrangement", description: "Prepare floral welcome basket in Royal Family Suite.", roomId: rooms[1]._id, hotelId: hotels[0]._id, assignedTo: staff1._id, assignedRole: "staff", priority: "medium", deadline: new Date(day(2)), status: "pending", createdBy: rec1._id },
    { title: "Lobby Audio & Lighting Check", description: "Verify evening banquet hall lighting.", hotelId: hotels[0]._id, assignedTo: staff1._id, assignedRole: "staff", priority: "low", status: "done", notes: "All lights tested OK", createdBy: admin._id },
    { title: "Deep Clean Royal Family Suite", description: "Full sanitization after checkout — VIP arriving at 2 PM.", roomId: rooms[1]._id, hotelId: hotels[0]._id, assignedTo: hk1._id, assignedRole: "housekeeping", priority: "high", isUrgent: true, status: "pending", createdBy: rec1._id },
    { title: "Refresh Oceanfront Villa", description: "Change bedsheets, restock minibar and bathrobes.", roomId: rooms[4]._id, hotelId: hotels[2]._id, assignedTo: hk2._id, assignedRole: "housekeeping", priority: "medium", status: "in_progress", createdBy: admin._id },
    { title: "Turn-down Service Penthouse 501", description: "Fresh linens and toiletries completed.", roomId: rooms[2]._id, hotelId: hotels[0]._id, assignedTo: hk1._id, assignedRole: "housekeeping", priority: "low", status: "done", notes: "All checklists completed", createdBy: admin._id },
  ]);

  await RoomServiceOrder.create([
    { guestName: "Ali Khan", roomNumber: "204", roomId: rooms[0]._id, items: "2x Aurelia Club Sandwich, 2x Fresh Orange Juice", totalAmount: 4200, status: "received" },
    { guestName: "Sara Ahmed", roomNumber: "301", roomId: rooms[1]._id, items: "1x Royal Mutton Karahi, 4x Garlic Naan, 2x Mint Margarita", totalAmount: 7800, status: "preparing", handledBy: staff1._id },
    { guestName: "Bilal Raza", roomNumber: "402", roomId: rooms[4]._id, items: "2x Espresso, 2x Chocolate Croissant", totalAmount: 2400, status: "delivered", handledBy: staff1._id },
  ]);

  await Attendance.create([
    { staffId: staff1._id, date: new Date(day(-2)).toISOString().slice(0, 10), shift: "Morning", checkInTime: new Date(day(-2) + 8 * 3600000), checkOutTime: new Date(day(-2) + 16 * 3600000), workingHours: 8, status: "checked_out" },
    { staffId: staff1._id, date: new Date(day(-1)).toISOString().slice(0, 10), shift: "Morning", checkInTime: new Date(day(-1) + 8 * 3600000), checkOutTime: new Date(day(-1) + 16.5 * 3600000), workingHours: 8.5, status: "checked_out" },
  ]);

  const supplies = await Supply.create([
    { name: "Luxury Bath Towels", category: "Linens", quantity: 45, unit: "pcs", minThreshold: 20 },
    { name: "Organic Shampoo & Soap Kits", category: "Toiletries", quantity: 8, unit: "boxes", minThreshold: 15, lowStockReported: true },
    { name: "Surface Disinfectant Spray", category: "Chemicals", quantity: 6, unit: "bottles", minThreshold: 10 },
    { name: "King Size Bed Linens", category: "Linens", quantity: 30, unit: "sets", minThreshold: 12 },
    { name: "Glass & Mirror Cleaner", category: "Chemicals", quantity: 18, unit: "bottles", minThreshold: 8 },
    { name: "Room Freshener (Aurelia Oud)", category: "Amenities", quantity: 5, unit: "cans", minThreshold: 10, lowStockReported: true },
  ]);
  await SupplyRequest.create([
    { supplyId: supplies[1]._id, itemName: "Organic Shampoo & Soap Kits", quantity: 20, note: "Urgent for weekend bookings", status: "pending", requestedBy: hk1._id },
    { supplyId: supplies[5]._id, itemName: "Room Freshener (Aurelia Oud)", quantity: 15, note: "Running low on floor 3", status: "approved", requestedBy: hk2._id },
  ]);

  await LeaveRequest.create([
    { staffId: staff2._id, staffName: staff2.name, department: "Concierge", fromDate: new Date(day(4)), toDate: new Date(day(6)), reason: "Family wedding", status: "pending" },
    { staffId: hk2._id, staffName: hk2.name, department: "Housekeeping", fromDate: new Date(day(8)), toDate: new Date(day(9)), reason: "Medical appointment", status: "pending" },
  ]);

  await GuestRequest.create([
    { guestName: "Ali Khan", userId: ali._id, bookingId: bookings[2]._id, roomId: rooms[0]._id, roomNumber: "204", type: "customer_request", category: "Extra Towels & Toiletries", subject: "Extra Towels & Pillows", message: "Please send 2 extra bath towels and feather pillows to Room 204.", status: "open", createdBy: ali._id },
    { guestName: "Sara Ahmed", userId: sara._id, bookingId: bookings[3]._id, roomId: rooms[1]._id, roomNumber: "301", type: "housekeeping_msg", category: "Room Cleaning", subject: "Express Room Cleaning", message: "Guest requested room cleaning before 1 PM.", status: "open", createdBy: rec1._id },
    { guestName: "Housekeeping", roomId: rooms[3]._id, roomNumber: "108", type: "maintenance", category: "Electrical / AC", subject: "AC Thermostat Replacement", message: "Room 108 AC thermostat needs technician check.", status: "in_progress", createdBy: hk1._id },
  ]);

  await Notification.create([
    { userId: admin._id, title: "New Booking GA0004", message: "Sara Ahmed booked Royal Family Suite (PKR 148,500).", type: "booking" },
    { userId: admin._id, title: "Online Payment Received", message: "PKR 148,500 received online for GA0004.", type: "payment" },
    { userId: admin._id, title: "Leave Request Submitted", message: "Kamran Ali (Concierge) requested 2 days leave.", type: "staff" },
    { userId: admin._id, title: "Maintenance Alert — Room 108", message: "AC thermostat flagged in Margalla View Room.", type: "maintenance" },
    { userId: admin._id, title: "Customer Complaint Logged", message: "Late room service report from Room 204.", type: "complaint" },
  ]);

  await ActivityLog.create([
    { actorId: admin._id, actorName: "Admin", actorRole: "admin", module: "Settings", action: "Configured hotel currency", details: "Set currency to PKR for The Grand Aurelia Hotel" },
    { actorId: rec1._id, actorName: "Hina Malik", actorRole: "receptionist", module: "Check-In", action: "Checked in guest", details: "GA0003 — Ali Khan → Room 204" },
    { actorId: staff1._id, actorName: "Usman Tariq", actorRole: "staff", module: "Tasks", action: "Started maintenance task", details: "Inspect AC Thermostat in Margalla View Room" },
    { actorId: hk1._id, actorName: "Ayesha Bibi", actorRole: "housekeeping", module: "Rooms", action: "Marked room clean", details: "Aurelia Deluxe Room ready for inspection" },
    { actorId: ali._id, actorName: "Ali Khan", actorRole: "customer", module: "Reviews", action: "Submitted 5-star review", details: "The Grand Aurelia — Lahore" },
  ]);

  await Wishlist.create({ userId: ali._id, hotels: [hotels[1]._id, hotels[2]._id] });
  await Setting.create({});

  console.log("Seed done for The Grand Aurelia Hotel!");
  console.log("Logins (password 123456):");
  console.log("  admin@grandaurelia.com | receptionist@grandaurelia.com | staff@grandaurelia.com | housekeeping@grandaurelia.com | customer@grandaurelia.com");
  await mongoose.disconnect();
})();
