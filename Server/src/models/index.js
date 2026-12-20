const mongoose = require("mongoose");
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });

const User = model(
  "User",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      passwordHash: { type: String, required: true },
      phone: String,
      cnicOrPassport: { type: String, default: "" },
      identityVerified: { type: Boolean, default: false },
      role: {
        type: String,
        enum: ["customer", "admin", "staff", "housekeeping", "receptionist"],
        default: "customer",
      },
      department: { type: String, default: "" },
      shift: { type: String, enum: ["Morning", "Evening", "Night", ""], default: "" },
      attendanceStatus: { type: String, enum: ["present", "absent", "late", "on_leave"], default: "present" },
      isVerified: { type: Boolean, default: false },
      verificationToken: String,
      accountStatus: { type: String, enum: ["active", "suspended"], default: "active" },
      resetToken: String,
      resetExpires: Date,
    },
    { timestamps: true }
  )
);

const Hotel = model(
  "Hotel",
  new Schema(
    {
      ownerId: { ...ref("User"), required: true, index: true },
      name: { type: String, required: true },
      description: String,
      address: String,
      city: { type: String, required: true, index: true },
      country: { type: String, required: true },
      images: [String],
      amenities: [String],
      policies: { type: String, default: "" },
      starRating: { type: Number, min: 1, max: 5, default: 5 },
      averageRating: { type: Number, default: 0 },
      reviewCount: { type: Number, default: 0 },
      status: { type: String, enum: ["pending", "approved", "rejected", "suspended"], default: "pending", index: true },
    },
    { timestamps: true }
  )
);

const Room = model(
  "Room",
  new Schema(
    {
      hotelId: { ...ref("Hotel"), required: true, index: true },
      roomNumber: { type: String, default: "" },
      roomName: { type: String, required: true },
      roomType: String,
      description: String,
      pricePerNight: { type: Number, required: true, min: 0 },
      totalRooms: { type: Number, required: true, min: 1 },
      maxGuests: { type: Number, required: true, min: 1 },
      beds: { type: Number, default: 1 },
      amenities: [String],
      images: [String],
      isActive: { type: Boolean, default: true },
      cleaningStatus: { type: String, enum: ["clean", "occupied", "dirty", "cleaning", "maintenance"], default: "clean" },
      inspectionStatus: { type: String, enum: ["pending", "approved", "needs_reclean"], default: "approved" },
      inspectionChecklist: { type: Object, default: {} },
      inspectionRemarks: { type: String, default: "" },
      damagedItems: { type: String, default: "" },
      housekeepingNote: { type: String, default: "" },
    },
    { timestamps: true }
  )
);

const Booking = model(
  "Booking",
  new Schema(
    {
      bookingReference: { type: String, unique: true },
      userId: { ...ref("User"), index: true },
      hotelId: { ...ref("Hotel"), index: true },
      roomId: { ...ref("Room"), index: true },
      checkIn: { type: Date, required: true },
      checkOut: { type: Date, required: true },
      guests: { type: Number, required: true, min: 1 },
      roomsBooked: { type: Number, required: true, min: 1 },
      guestDetails: { name: String, email: String, phone: String, cnicOrPassport: String },
      isWalkIn: { type: Boolean, default: false },
      assignedRoomNumber: { type: String, default: "" },
      cnicVerified: { type: Boolean, default: false },
      securityDeposit: { type: Number, default: 0 },
      extraCharges: [{ label: String, amount: Number }],
      extraChargesTotal: { type: Number, default: 0 },
      finalBill: Number,
      checkedInAt: Date,
      checkedOutAt: Date,
      totalNights: Number,
      pricePerNight: Number,
      subtotal: Number,
      couponCode: { type: String, default: "" },
      discountAmount: { type: Number, default: 0 },
      taxes: Number,
      totalAmount: Number,
      currency: { type: String, default: "PKR" },
      paymentMethod: { type: String, enum: ["cash_on_arrival", "online"], default: "cash_on_arrival" },
      bookingStatus: {
        type: String,
        enum: ["pending", "confirmed", "checked_in", "cancelled", "completed", "expired"],
        default: "confirmed",
      },
      paymentStatus: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
      refundStatus: { type: String, enum: ["none", "requested", "approved", "rejected"], default: "none" },
      reminderSent: { type: Boolean, default: false },
      expiresAt: Date,
    },
    { timestamps: true }
  )
);

const Review = model(
  "Review",
  new Schema(
    {
      userId: ref("User"),
      hotelId: ref("Hotel"),
      bookingId: { ...ref("Booking"), unique: true },
      rating: { type: Number, min: 1, max: 5, required: true },
      comment: String,
      adminReply: { type: String, default: "" },
      repliedAt: Date,
    },
    { timestamps: true }
  )
);

const Wishlist = model(
  "Wishlist",
  new Schema({ userId: { ...ref("User"), unique: true }, hotels: [ref("Hotel")] }, { timestamps: true })
);

const Notification = model(
  "Notification",
  new Schema(
    {
      userId: { ...ref("User"), index: true },
      title: String,
      message: String,
      type: { type: String, default: "info" }, // booking | payment | staff | maintenance | complaint | hotel | reception
      isRead: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

const Task = model(
  "Task",
  new Schema(
    {
      title: { type: String, required: true },
      description: { type: String, default: "" },
      roomId: ref("Room"),
      hotelId: ref("Hotel"),
      assignedTo: ref("User"),
      assignedRole: { type: String, enum: ["staff", "housekeeping", "receptionist"], default: "staff" },
      status: { type: String, enum: ["pending", "accepted", "in_progress", "done", "incomplete"], default: "pending" },
      priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
      isUrgent: { type: Boolean, default: false },
      deadline: Date,
      deadlineReminded: { type: Boolean, default: false },
      notes: { type: String, default: "" },
      problemReport: { type: String, default: "" },
      createdBy: ref("User"),
    },
    { timestamps: true }
  )
);

const Service = model(
  "Service",
  new Schema(
    {
      name: { type: String, required: true },
      category: {
        type: String,
        enum: ["Restaurant", "Laundry", "Room Service", "Spa & Gym", "Airport Pickup"],
        required: true,
      },
      price: { type: Number, required: true, min: 0 },
      description: { type: String, default: "" },
      isAvailable: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

const LeaveRequest = model(
  "LeaveRequest",
  new Schema(
    {
      staffId: ref("User"),
      staffName: String,
      department: String,
      fromDate: Date,
      toDate: Date,
      reason: String,
      status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    },
    { timestamps: true }
  )
);

const Setting = model(
  "Setting",
  new Schema(
    {
      siteName: { type: String, default: "The Grand Aurelia Hotel" },
      tagline: { type: String, default: "Luxury Hotel & Resort" },
      logoUrl: { type: String, default: "" },
      address: { type: String, default: "Main Boulevard, Gulberg III, Lahore, Pakistan" },
      contactEmail: { type: String, default: "info@grandaurelia.com" },
      contactPhone: { type: String, default: "+92 300 855 4444" },
      checkInTime: { type: String, default: "14:00" },
      checkOutTime: { type: String, default: "12:00" },
      currency: { type: String, default: "PKR" },
      taxRate: { type: Number, default: 10 },
      bookingPolicies: {
        type: String,
        default: "Free cancellation up to 48 hours before check-in. Valid CNIC or Passport is required at check-in.",
      },
      smtpHost: { type: String, default: "smtp.grandaurelia.com" },
      smtpPort: { type: Number, default: 587 },
      smtpUser: { type: String, default: "" },
      emailNotifications: { type: Boolean, default: true },
      bookingAlerts: { type: Boolean, default: true },
      cancellationAlerts: { type: Boolean, default: true },
      cashOnArrivalEnabled: { type: Boolean, default: true },
      onlinePaymentEnabled: { type: Boolean, default: true },
      stripePublicKey: { type: String, default: "" },
      rolePermissions: {
        type: Object,
        default: {
          admin: ["All Permissions"],
          receptionist: ["Manage Bookings", "Check-In / Check-Out", "Collect Payments"],
          staff: ["Manage Tasks", "View Rooms", "Services"],
          housekeeping: ["Update Room Cleaning", "Complete Cleaning Tasks"],
          customer: ["Book Rooms", "Write Reviews", "Wishlist"],
        },
      },
    },
    { timestamps: true }
  )
);

const ActivityLog = model(
  "ActivityLog",
  new Schema(
    { actorId: ref("User"), actorName: String, actorRole: { type: String, default: "admin" }, module: String, action: String, details: String },
    { timestamps: true }
  )
);

const GuestRequest = model(
  "GuestRequest",
  new Schema(
    {
      guestName: String,
      userId: ref("User"),
      bookingId: ref("Booking"),
      roomId: ref("Room"),
      roomNumber: String,
      type: {
        type: String,
        enum: ["customer_request", "room_service", "laundry", "maintenance", "housekeeping_msg", "staff_msg", "room_change"],
        default: "customer_request",
      },
      category: { type: String, default: "" },
      forwardedTo: { type: String, default: "" },
      subject: { type: String, required: true },
      message: { type: String, default: "" },
      responseNotes: { type: String, default: "" },
      status: { type: String, enum: ["open", "in_progress", "resolved"], default: "open" },
      createdBy: ref("User"),
    },
    { timestamps: true }
  )
);

const Supply = model(
  "Supply",
  new Schema(
    {
      name: { type: String, required: true },
      category: { type: String, default: "Cleaning" },
      quantity: { type: Number, default: 0 },
      unit: { type: String, default: "pcs" },
      minThreshold: { type: Number, default: 10 },
      lowStockReported: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

const SupplyRequest = model(
  "SupplyRequest",
  new Schema(
    {
      supplyId: ref("Supply"),
      itemName: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 },
      note: { type: String, default: "" },
      status: { type: String, enum: ["pending", "approved", "delivered"], default: "pending" },
      requestedBy: ref("User"),
    },
    { timestamps: true }
  )
);

const RoomServiceOrder = model(
  "RoomServiceOrder",
  new Schema(
    {
      guestName: String,
      roomNumber: String,
      roomId: ref("Room"),
      items: { type: String, required: true },
      totalAmount: { type: Number, default: 0 },
      status: { type: String, enum: ["received", "preparing", "on_the_way", "delivered", "issue"], default: "received" },
      issueNote: { type: String, default: "" },
      handledBy: ref("User"),
    },
    { timestamps: true }
  )
);

const Attendance = model(
  "Attendance",
  new Schema(
    {
      staffId: { ...ref("User"), required: true, index: true },
      date: { type: String, required: true },
      shift: { type: String, default: "Morning" },
      checkInTime: Date,
      checkOutTime: Date,
      workingHours: { type: Number, default: 0 },
      status: { type: String, enum: ["checked_in", "checked_out", "absent", "on_leave"], default: "checked_in" },
    },
    { timestamps: true }
  )
);

module.exports = {
  User, Hotel, Room, Booking, Review, Wishlist, Notification,
  Task, Service, LeaveRequest, Setting, ActivityLog, GuestRequest, Supply, SupplyRequest, RoomServiceOrder, Attendance,
};
