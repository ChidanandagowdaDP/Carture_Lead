const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const { restrictTo } = require("../middleware/roleMiddleware");
const { authLimiter } = require("../middleware/rateLimiter");
const {
  validate,
  registerRules,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
  changePasswordRules,
} = require("../validators/authValidators");

// Public
router.post("/login", authLimiter, loginRules, validate, login);
router.post("/refresh", refresh);
router.get("/verify-email/:token", verifyEmail);
router.post("/forgot-password", authLimiter, forgotPasswordRules, validate, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPasswordRules, validate, resetPassword);

// Master only - create employees/masters
router.post("/register", protect, restrictTo("master"), registerRules, validate, register);

// Authenticated
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.post("/change-password", protect, changePasswordRules, validate, changePassword);
router.get("/sessions", protect, listSessions);
router.delete("/sessions/:sessionId", protect, revokeSession);

module.exports = router;
