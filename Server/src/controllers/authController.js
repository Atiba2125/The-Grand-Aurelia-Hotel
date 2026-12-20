const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, ActivityLog } = require("../models");
const { httpError } = require("../utils");
const { sendMail, emailRole } = require("../utils/email");

const makeToken = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const safeUser = (u) => ({
  _id: u._id, name: u.name, email: u.email, phone: u.phone, cnicOrPassport: u.cnicOrPassport,
  role: u.role, department: u.department, shift: u.shift, accountStatus: u.accountStatus,
});
const logUser = (u, module, action, details = "") =>
  ActivityLog.create({ actorId: u._id, actorName: u.name, actorRole: u.role, module, action, details });

exports.register = async (req, res) => {
  const { name, email, password, phone, role } = req.body;
  if (!name || !email || !password) throw httpError(400, "Name, email and password are required");
  if (password.length < 6) throw httpError(400, "Password must be at least 6 characters");
  if (await User.findOne({ email: email.toLowerCase() })) throw httpError(400, "Email already registered");

  // Owner role removed (Admin is the owner). Public registration allows customer, receptionist, staff, housekeeping.
  const allowedRoles = ["customer", "staff", "housekeeping", "receptionist"];
  const verificationToken = crypto.randomBytes(20).toString("hex");
  const user = await User.create({
    name, email, phone,
    role: allowedRoles.includes(role) ? role : "customer",
    verificationToken,
    passwordHash: await bcrypt.hash(password, 10),
  });
  await logUser(user, "Auth", "Registered account", `${user.email} (${user.role})`);

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
  // Await emails in parallel so Vercel serverless doesn't kill them before SMTP completes
  await Promise.allSettled([
    sendMail({
      to: user.email,
      subject: "Welcome & Verify Your Email",
      heading: `Welcome to The Grand Aurelia Hotel, ${user.name}!`,
      body: `<p>Your account has been created successfully. Please verify your email address to activate all guest benefits.</p>`,
      ctaText: "Verify Email Address",
      ctaUrl: verifyUrl,
    }),
    emailRole("admin", {
      subject: `New ${user.role} Registered`,
      heading: "New Account Registration Alert",
      body: `<p><b>Name:</b> ${user.name}<br/><b>Email:</b> ${user.email}<br/><b>Role:</b> ${user.role}<br/><b>Phone:</b> ${user.phone || "-"}</p>`,
    }),
  ]);

  res.status(201).json({ token: makeToken(user), user: safeUser(user) });
};

exports.verifyEmail = async (req, res) => {
  const user = await User.findOne({ verificationToken: req.params.token });
  if (!user) throw httpError(400, "Invalid or already used verification link");
  user.isVerified = true;
  user.verificationToken = undefined;
  await user.save();
  await logUser(user, "Auth", "Verified email", user.email);
  res.json({ message: "Your email has been verified successfully!" });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) throw httpError(401, "Invalid email or password");
  if (user.accountStatus === "suspended") throw httpError(403, "Your account is suspended");
  await logUser(user, "Auth", "Signed in", user.email);
  res.json({ token: makeToken(user), user: safeUser(user) });
};

exports.logout = (req, res) => res.json({ message: "Logged out" });

exports.me = (req, res) => res.json({ user: safeUser(req.user) });

exports.updateProfile = async (req, res) => {
  const { name, email, phone, cnicOrPassport } = req.body;
  if (email && email.toLowerCase() !== req.user.email) {
    if (await User.findOne({ email: email.toLowerCase() })) throw httpError(400, "Email already in use");
    req.user.email = email.toLowerCase();
  }
  if (name) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (cnicOrPassport !== undefined) req.user.cnicOrPassport = cnicOrPassport;
  await req.user.save();
  await logUser(req.user, "Profile", "Updated profile", req.user.name);
  res.json({ user: safeUser(req.user) });
};

exports.changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!(await bcrypt.compare(oldPassword || "", req.user.passwordHash))) throw httpError(400, "Old password is wrong");
  if (!newPassword || newPassword.length < 6) throw httpError(400, "New password must be at least 6 characters");
  req.user.passwordHash = await bcrypt.hash(newPassword, 10);
  await req.user.save();
  await logUser(req.user, "Auth", "Changed password", req.user.email);
  res.json({ message: "Password changed" });
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user) throw httpError(404, "No account found with this email");
  const resetCode = String(Math.floor(100000 + Math.random() * 900000));
  user.resetToken = resetCode;
  user.resetExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();
  await logUser(user, "Auth", "Requested password reset", user.email);
  const resetUrl = `${process.env.CLIENT_URL}/forgot-password?email=${encodeURIComponent(user.email)}&code=${resetCode}`;
  await sendMail({
    to: user.email,
    subject: "Password Reset Request",
    heading: "Reset Your Password",
    body: `<p>Hello ${user.name},</p><p>Use the 6-digit code below or click the button to reset your password (valid for 15 minutes):</p><p style="font-size:24px;letter-spacing:4px;color:#aa8453;font-weight:bold;">${resetCode}</p>`,
    ctaText: "Reset Password",
    ctaUrl: resetUrl,
  });
  res.json({ message: "Password reset link & 6-digit code sent to your email (valid 15 mins)." });
};

exports.resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) throw httpError(400, "Password must be at least 6 characters");
  const user = await User.findOne({
    email: String(email || "").toLowerCase(),
    resetToken: String(code || "").trim(),
    resetExpires: { $gt: new Date() },
  });
  if (!user) throw httpError(400, "Invalid or expired reset code");
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetToken = undefined;
  user.resetExpires = undefined;
  await user.save();
  await logUser(user, "Auth", "Reset password", user.email);
  res.json({ message: "Password reset successful. You can now sign in." });
};
