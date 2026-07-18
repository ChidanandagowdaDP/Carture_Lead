const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const LoginHistory = require("../models/LoginHistory");
const sendEmail = require("../utils/sendEmail");
const logActivity = require("../utils/logActivity");
const { generateAccessToken, generateRefreshToken, hashToken } = require("../utils/generateTokens");

const REFRESH_COOKIE_NAME = "refreshToken";

const msFromExpiry = (expiry) => {
  // supports "7d", "15m", "1h" style strings from env
  const match = /^(\d+)([smhd])$/.exec(expiry);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2]];
  return value * unit;
};

const setRefreshCookie = (res, rawToken, expiresAt) => {
  res.cookie(REFRESH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    expires: expiresAt,
    path: "/api/v1/auth", // only sent to auth routes (refresh/logout)
  });
};

const issueSession = async (user, req, res, rememberMe) => {
  const accessToken = generateAccessToken(user);
  const { raw, hash } = generateRefreshToken();

  const ttl = rememberMe
    ? msFromExpiry(process.env.JWT_REFRESH_EXPIRES_REMEMBER || "30d")
    : msFromExpiry(process.env.JWT_REFRESH_EXPIRES || "7d");
  const expiresAt = new Date(Date.now() + ttl);

  await RefreshToken.create({
    user: user._id,
    tokenHash: hash,
    userAgent: req.headers["user-agent"],
    ip: req.ip,
    rememberMe: !!rememberMe,
    expiresAt,
  });

  setRefreshCookie(res, raw, expiresAt);
  return accessToken;
};

// @desc    Register a new user (Master creates Employees; first Master via seed script)
// @route   POST /api/v1/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, "An account with this email already exists.");

  // Only an authenticated master can create another master/employee directly.
  // Public self-registration (if enabled) always creates an employee pending verification.
  const assignedRole = req.user?.role === "master" && role ? role : "employee";

  const user = await User.create({
    name,
    email,
    password,
    role: assignedRole,
    createdBy: req.user?._id || null,
  });

  const verificationToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: "Verify your email",
      html: `<p>Hi ${user.name},</p><p>Please verify your email by clicking the link below:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });
  } catch (err) {
    // Registration still succeeds even if the email provider is down.
  }

  await logActivity({ req, userId: req.user?._id || user._id, action: "USER_REGISTERED", module: "Auth", targetId: user._id });

  res.status(201).json({
    success: true,
    message: "Account created. Please check your email to verify your account.",
    data: { user: user.toSafeObject() },
  });
});

// @desc    Verify email via token
// @route   GET /api/v1/auth/verify-email/:token
const verifyEmail = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash("sha256").update(req.params.token).digest("hex");
  const user = await User.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpires: { $gt: Date.now() },
  }).select("+emailVerificationToken +emailVerificationExpires");

  if (!user) throw new ApiError(400, "Verification link is invalid or has expired.");

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({ success: true, message: "Email verified successfully." });
});

// @desc    Login
// @route   POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;

  const user = await User.findOne({ email, isDeleted: false }).select("+password");

  const recordHistory = (status) =>
    LoginHistory.create({
      user: user?._id,
      email,
      status,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (user.isLocked()) {
    await recordHistory("failed_locked");
    throw new ApiError(423, "Account temporarily locked due to multiple failed attempts. Try again later.");
  }

  if (!user.isActive) {
    await recordHistory("failed_inactive");
    throw new ApiError(403, "Your account has been disabled. Contact your administrator.");
  }

  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    user.failedLoginAttempts += 1;
    const maxAttempts = Number(process.env.MAX_LOGIN_ATTEMPTS) || 5;
    if (user.failedLoginAttempts >= maxAttempts) {
      user.lockUntil = new Date(Date.now() + (Number(process.env.LOCK_TIME_MINUTES) || 15) * 60 * 1000);
    }
    await user.save({ validateBeforeSave: false });
    await recordHistory("failed_password");
    throw new ApiError(401, "Invalid email or password.");
  }

  // Successful login: reset lockout counters
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLogin = new Date();
  user.isOnline = true;
  await user.save({ validateBeforeSave: false });
  await recordHistory("success");

  const accessToken = await issueSession(user, req, res, !!rememberMe);
  await logActivity({ req, userId: user._id, action: "LOGIN", module: "Auth" });

  res.status(200).json({
    success: true,
    data: { user: user.toSafeObject(), accessToken },
  });
});

// @desc    Refresh access token using httpOnly refresh cookie (rotates refresh token)
// @route   POST /api/v1/auth/refresh
const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawToken) throw new ApiError(401, "No refresh token provided.");

  const hash = hashToken(rawToken);
  const stored = await RefreshToken.findOne({ tokenHash: hash });

  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    throw new ApiError(401, "Session expired. Please log in again.");
  }

  const user = await User.findById(stored.user);
  if (!user || user.isDeleted || !user.isActive) {
    throw new ApiError(401, "Account no longer available.");
  }

  // Rotate: revoke old token, issue a brand new one (mitigates replay attacks)
  stored.revoked = true;
  stored.revokedAt = new Date();
  await stored.save();

  const accessToken = await issueSession(user, req, res, stored.rememberMe);

  res.status(200).json({ success: true, data: { user: user.toSafeObject(), accessToken } });
});

// @desc    Logout current device (revokes the refresh token in the cookie)
// @route   POST /api/v1/auth/logout
const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawToken) {
    const hash = hashToken(rawToken);
    await RefreshToken.updateOne({ tokenHash: hash }, { revoked: true, revokedAt: new Date() });
  }

  if (req.user) {
    const activeSessions = await RefreshToken.countDocuments({ user: req.user._id, revoked: false, expiresAt: { $gt: new Date() } });
    if (activeSessions === 0) {
      await User.findByIdAndUpdate(req.user._id, { isOnline: false });
    }
    await logActivity({ req, userId: req.user._id, action: "LOGOUT", module: "Auth" });
  }

  res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });
  res.status(200).json({ success: true, message: "Logged out successfully." });
});

// @desc    List active sessions/devices for the current user
// @route   GET /api/v1/auth/sessions
const listSessions = asyncHandler(async (req, res) => {
  const sessions = await RefreshToken.find({
    user: req.user._id,
    revoked: false,
    expiresAt: { $gt: new Date() },
  })
    .select("userAgent ip rememberMe createdAt expiresAt")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, data: { sessions } });
});

// @desc    Revoke a specific session (e.g. remote logout of another device)
// @route   DELETE /api/v1/auth/sessions/:sessionId
const revokeSession = asyncHandler(async (req, res) => {
  const session = await RefreshToken.findOne({ _id: req.params.sessionId, user: req.user._id });
  if (!session) throw new ApiError(404, "Session not found.");

  session.revoked = true;
  session.revokedAt = new Date();
  await session.save();

  res.status(200).json({ success: true, message: "Session revoked." });
});

// @desc    Forgot password - sends reset link
// @route   POST /api/v1/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email, isDeleted: false });

  // Always respond the same way to avoid leaking which emails are registered.
  const genericResponse = {
    success: true,
    message: "If an account with that email exists, a reset link has been sent.",
  };

  if (!user) return res.status(200).json(genericResponse);

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your password",
      html: `<p>Hi ${user.name},</p><p>You requested a password reset. This link expires in 1 hour:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you didn't request this, you can ignore this email.</p>`,
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    throw new ApiError(500, "Could not send reset email. Please try again later.");
  }

  res.status(200).json(genericResponse);
});

// @desc    Reset password using token from email
// @route   POST /api/v1/auth/reset-password/:token
const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash("sha256").update(req.params.token).digest("hex");
  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: Date.now() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) throw new ApiError(400, "Reset link is invalid or has expired.");

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Invalidate all existing sessions on password reset
  await RefreshToken.updateMany({ user: user._id, revoked: false }, { revoked: true, revokedAt: new Date() });

  await logActivity({ req, userId: user._id, action: "PASSWORD_RESET", module: "Auth" });

  res.status(200).json({ success: true, message: "Password reset successfully. Please log in." });
});

// @desc    Change password while logged in
// @route   POST /api/v1/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) throw new ApiError(401, "Current password is incorrect.");

  user.password = newPassword;
  await user.save();

  // Keep current session alive, but revoke all other devices for safety
  const currentRaw = req.cookies?.[REFRESH_COOKIE_NAME];
  const currentHash = currentRaw ? hashToken(currentRaw) : null;
  await RefreshToken.updateMany(
    { user: user._id, revoked: false, tokenHash: { $ne: currentHash } },
    { revoked: true, revokedAt: new Date() }
  );

  await logActivity({ req, userId: user._id, action: "PASSWORD_CHANGED", module: "Auth" });

  res.status(200).json({ success: true, message: "Password changed successfully." });
});

// @desc    Get current logged-in user
// @route   GET /api/v1/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user.toSafeObject() } });
});

module.exports = {
  register,
  verifyEmail,
  login,
  refresh,
  logout,
  listSessions,
  revokeSession,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
};
