const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { httpError } = require("../utils");

// Logged in user required
exports.protect = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw httpError(401, "Please login first");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw httpError(401, "Invalid or expired token");
  }
  const user = await User.findById(payload.id);
  if (!user) throw httpError(401, "User not found");
  if (user.accountStatus === "suspended") throw httpError(403, "Your account is suspended");
  req.user = user;
  next();
};

// Sets req.user if a valid token is sent, but never blocks the request
exports.optionalAuth = async (req, res, next) => {
  try {
    const token = (req.headers.authorization || "").slice(7);
    if (token) req.user = await User.findById(jwt.verify(token, process.env.JWT_SECRET).id);
  } catch {}
  next();
};

// Only given roles allowed
exports.allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw httpError(403, "You are not allowed to do this");
  next();
};

exports.notFound = (req, res) => res.status(404).json({ message: "Route not found" });

// Central error handler
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  if (err.code === 11000) {
    status = 400;
    message = "Already exists (duplicate value)";
  }
  if (err.name === "ValidationError") status = 400;
  if (err.name === "CastError") {
    status = 400;
    message = "Invalid id";
  }
  if (status === 500) {
    console.error(err);
    if (process.env.NODE_ENV === "production") message = "Server error";
  }
  res.status(status).json({ message });
};
