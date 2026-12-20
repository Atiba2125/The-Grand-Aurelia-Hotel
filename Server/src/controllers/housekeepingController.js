const { Room, Task, GuestRequest, Supply, SupplyRequest, Notification, ActivityLog } = require("../models");
const { httpError } = require("../utils");
const { emailRole } = require("../utils/email");

const log = (req, module, action, details = "") =>
  ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module, action, details });

// ---------- 1. Dashboard ----------
exports.overview = async (req, res) => {
  const [rooms, tasks, supplies] = await Promise.all([
    Room.find().populate("hotelId", "name city").sort("roomNumber"),
    Task.find({ assignedRole: "housekeeping" }).populate("roomId", "roomName roomNumber").sort("-createdAt"),
    Supply.find(),
  ]);

  const urgentTasks = tasks.filter((t) => (t.isUrgent || t.priority === "high") && t.status !== "done");
  const needsCleaning = rooms.filter((r) => ["dirty", "cleaning"].includes(r.cleaningStatus));

  res.json({
    stats: {
      totalAssignedRooms: rooms.length,
      pendingTasks: tasks.filter((t) => ["pending", "accepted"].includes(t.status)).length,
      inProgressTasks: tasks.filter((t) => t.status === "in_progress").length,
      completedTasks: tasks.filter((t) => t.status === "done").length,
      waitingInspection: rooms.filter((r) => r.inspectionStatus === "pending").length,
      urgentRequests: urgentTasks.length,
      lowStockItems: supplies.filter((s) => s.quantity <= s.minThreshold).length,
    },
    urgentTasks: urgentTasks.slice(0, 6),
    needsCleaning: needsCleaning.slice(0, 6),
  });
};

// ---------- 2. Room Management ----------
exports.listRooms = async (req, res) => {
  const rooms = await Room.find().populate("hotelId", "name city").sort("roomNumber");
  res.json({ rooms });
};

exports.updateRoomStatus = async (req, res) => {
  const { cleaningStatus, housekeepingNote } = req.body;
  const valid = ["clean", "occupied", "dirty", "cleaning", "maintenance"];
  if (cleaningStatus && !valid.includes(cleaningStatus)) throw httpError(400, "Invalid room status");
  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  if (cleaningStatus) {
    room.cleaningStatus = cleaningStatus;
    if (cleaningStatus === "clean") room.inspectionStatus = "pending";
  }
  if (housekeepingNote !== undefined) room.housekeepingNote = housekeepingNote;
  await room.save();
  await log(req, "Housekeeping", `Updated room status to ${room.cleaningStatus}`, `${room.roomName} (#${room.roomNumber || "-"})`);
  res.json({ room });
};

// ---------- 3. Cleaning Task Management ----------
exports.listTasks = async (req, res) => {
  const tasks = await Task.find({ assignedRole: "housekeeping" })
    .populate("roomId", "roomName roomNumber cleaningStatus")
    .populate("hotelId", "name")
    .sort("-createdAt");
  res.json({ tasks });
};

exports.updateTask = async (req, res) => {
  const { status, notes } = req.body;
  const valid = ["pending", "accepted", "in_progress", "done", "incomplete"];
  if (status && !valid.includes(status)) throw httpError(400, "Invalid task status");

  const task = await Task.findById(req.params.id);
  if (!task) throw httpError(404, "Task not found");
  if (status) task.status = status;
  if (notes !== undefined) task.notes = notes;
  await task.save();

  if (task.roomId) {
    if (status === "in_progress") await Room.findByIdAndUpdate(task.roomId, { cleaningStatus: "cleaning" });
    if (status === "done") await Room.findByIdAndUpdate(task.roomId, { cleaningStatus: "clean", inspectionStatus: "pending", housekeepingNote: notes || "Cleaned — awaiting inspection" });
    if (status === "incomplete") await Room.findByIdAndUpdate(task.roomId, { cleaningStatus: "dirty", housekeepingNote: notes || "Task reported incomplete" });
  }
  await log(req, "Cleaning Tasks", `Marked task ${task.status}`, task.title);
  res.json({ task });
};

// ---------- 4. Room Inspection ----------
exports.inspectRoom = async (req, res) => {
  const { result, checklist, remarks, damagedItems } = req.body; // result: "approved" (Passed) | "needs_reclean" (Failed)
  if (!["approved", "needs_reclean"].includes(result)) throw httpError(400, "Inspection result must be Passed or Failed");

  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");

  room.inspectionStatus = result;
  room.inspectionChecklist = checklist || {};
  room.inspectionRemarks = remarks || "";
  room.damagedItems = damagedItems || "";
  if (result === "approved") {
    room.cleaningStatus = "clean";
    room.housekeepingNote = remarks || "Inspection passed — ready for guest";
  } else {
    room.cleaningStatus = "dirty";
    room.housekeepingNote = remarks || "Inspection failed — sent for re-cleaning";
    await Task.create({
      title: `Re-Clean Required: ${room.roomName} (#${room.roomNumber || "-"})`,
      description: remarks || "Failed room inspection",
      roomId: room._id, hotelId: room.hotelId, assignedRole: "housekeeping", priority: "high", isUrgent: true, createdBy: req.user._id,
    });
  }
  await room.save();

  // If damaged items reported, automatically create maintenance request
  if (damagedItems && damagedItems.trim()) {
    await GuestRequest.create({
      roomId: room._id, roomNumber: room.roomNumber, type: "maintenance", category: "Damaged Item",
      subject: `Damaged Item Reported — ${room.roomName} (#${room.roomNumber || "-"})`,
      message: damagedItems, createdBy: req.user._id,
    });
    await Notification.create({ userId: req.user._id, title: `Damaged Item: ${room.roomName}`, message: damagedItems, type: "maintenance" });
  }

  await Notification.create({
    userId: req.user._id,
    title: `Inspection ${result === "approved" ? "Passed" : "Failed"} — ${room.roomName}`,
    message: remarks || (result === "approved" ? "Room approved and ready." : "Sent for re-cleaning."),
    type: "inspection",
  });
  await log(req, "Room Inspection", `Inspection ${result === "approved" ? "Passed" : "Failed"}`, room.roomName);
  if (result === "needs_reclean") {
    await emailRole("housekeeping", {
      subject: `Room Inspection Failed — ${room.roomName} (#${room.roomNumber || "-"})`,
      heading: "Room Inspection Failure — Urgent Re-Clean",
      body: `<p>Room <b>${room.roomName}</b> (#${room.roomNumber || "-"}) failed inspection and has been sent back for urgent re-cleaning.<br/><b>Remarks:</b> ${remarks || "-"}<br/><b>Damaged Items:</b> ${damagedItems || "None"}</p>`,
    });
  }
  res.json({ room });
};

// ---------- 5. Maintenance Requests ----------
exports.listMaintenance = async (req, res) => {
  const requests = await GuestRequest.find({ type: "maintenance" })
    .populate("roomId", "roomName roomNumber")
    .populate("createdBy", "name role")
    .sort("-createdAt");
  res.json({ requests });
};

exports.createMaintenance = async (req, res) => {
  const { roomId, roomNumber, category, subject, message } = req.body;
  if (!subject) throw httpError(400, "Issue subject is required");
  let hotelId;
  if (roomId) {
    const rm = await Room.findByIdAndUpdate(roomId, { cleaningStatus: "maintenance", housekeepingNote: subject });
    if (rm) hotelId = rm.hotelId;
  }
  const item = await GuestRequest.create({
    roomId: roomId || undefined, roomNumber: roomNumber || "", type: "maintenance",
    category: category || "Furniture / Equipment", subject, message: message || "", createdBy: req.user._id,
  });
  await Task.create({
    title: `[${category || "Maintenance"}] ${subject}`,
    description: `${roomNumber ? `Room #${roomNumber}: ` : ""}${message || ""}`,
    roomId: roomId || undefined, hotelId, assignedRole: "staff", priority: "high", createdBy: req.user._id,
  });
  await Notification.create({ userId: req.user._id, title: `Maintenance Submitted: ${subject}`, message: message || category, type: "maintenance" });
  await log(req, "Maintenance", "Submitted maintenance request", `${category}: ${subject}`);
  await emailRole("staff", {
    subject: `New Maintenance Task: ${subject}`,
    heading: "New Maintenance Request from Housekeeping",
    body: `<p><b>Room:</b> #${roomNumber || "-"}<br/><b>Category:</b> ${category}<br/><b>Issue:</b> ${subject}<br/><b>Details:</b> ${message || "-"}</p>`,
  });
  res.status(201).json({ request: item });
};

// ---------- 6. Inventory Management ----------
exports.inventory = async (req, res) => {
  const [supplies, requests] = await Promise.all([
    Supply.find().sort("name"),
    SupplyRequest.find().populate("requestedBy", "name").sort("-createdAt"),
  ]);
  res.json({ supplies, requests });
};

exports.reportLowStock = async (req, res) => {
  const item = await Supply.findByIdAndUpdate(req.params.id, { lowStockReported: true }, { new: true });
  if (!item) throw httpError(404, "Supply item not found");
  await Notification.create({
    userId: req.user._id,
    title: `Low Stock Alert: ${item.name}`,
    message: `Only ${item.quantity} ${item.unit} left (min threshold: ${item.minThreshold}).`,
    type: "low_stock",
  });
  await log(req, "Inventory", "Reported low stock", `${item.name} (${item.quantity} ${item.unit})`);
  res.json({ supply: item });
};

exports.createSupplyRequest = async (req, res) => {
  const { supplyId, itemName, quantity, note } = req.body;
  if (!itemName || !(Number(quantity) >= 1)) throw httpError(400, "Item name and quantity are required");
  const request = await SupplyRequest.create({
    supplyId: supplyId || undefined, itemName, quantity: Number(quantity), note: note || "", requestedBy: req.user._id,
  });
  await log(req, "Inventory", "Requested cleaning supplies", `${itemName} × ${quantity}`);
  res.status(201).json({ request });
};

// ---------- 7. Guest Requests ----------
exports.listGuestRequests = async (req, res) => {
  const requests = await GuestRequest.find({
    type: { $in: ["customer_request", "laundry", "housekeeping_msg", "room_service"] },
  }).populate("roomId", "roomName roomNumber").sort("-createdAt");
  res.json({ requests });
};

exports.updateGuestRequest = async (req, res) => {
  const { status, forwardTo } = req.body;
  const item = await GuestRequest.findById(req.params.id);
  if (!item) throw httpError(404, "Request not found");
  if (status) item.status = status;
  if (forwardTo) {
    item.forwardedTo = forwardTo;
    item.status = "in_progress";
    await Task.create({
      title: `[Forwarded from Housekeeping] ${item.subject}`,
      description: `${item.roomNumber ? `Room #${item.roomNumber}: ` : ""}${item.message || ""}`,
      roomId: item.roomId, assignedRole: forwardTo === "receptionist" ? "receptionist" : "staff",
      priority: "medium", createdBy: req.user._id,
    });
    await log(req, "Guest Requests", `Forwarded to ${forwardTo}`, item.subject);
  }
  await item.save();
  res.json({ request: item });
};

// ---------- 8. Notifications ----------
exports.notifications = async (req, res) => {
  const type = req.query.type || "all";
  const allowedTypes = ["housekeeping", "urgent", "inspection", "maintenance", "low_stock"];
  const filter = type === "all" ? { type: { $in: allowedTypes } } : { type };
  const [notifs, urgentTasks, lowSupplies] = await Promise.all([
    Notification.find(filter).sort("-createdAt").limit(50),
    Task.find({ assignedRole: "housekeeping", status: { $ne: "done" }, $or: [{ isUrgent: true }, { priority: "high" }] }).populate("roomId", "roomName roomNumber"),
    Supply.find({ $expr: { $lte: ["$quantity", "$minThreshold"] } }),
  ]);

  const urgentAlerts = urgentTasks.map((t) => ({
    _id: "urg-" + t._id, type: "urgent",
    title: `Urgent Cleaning: ${t.title}`,
    message: `${t.roomId?.roomName || ""} ${t.description || ""}`.trim(),
    createdAt: t.createdAt,
  }));
  const lowAlerts = lowSupplies.map((s) => ({
    _id: "low-" + s._id, type: "low_stock",
    title: `Low Stock: ${s.name}`,
    message: `Remaining stock: ${s.quantity} ${s.unit} (Minimum: ${s.minThreshold}).`,
    createdAt: s.updatedAt,
  }));

  const combined =
    type === "urgent" ? urgentAlerts
      : type === "low_stock" ? [...lowAlerts, ...notifs]
      : type === "all" ? [...urgentAlerts, ...lowAlerts, ...notifs]
      : notifs;
  res.json({ notifications: combined });
};
