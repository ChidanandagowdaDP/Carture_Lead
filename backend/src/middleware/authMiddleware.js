const jwt = require("jsonwebtoken");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");

// Verifies the short-lived access token. Frontend sends it as
// `Authorization: Bearer <token>`.
const protect = asyncHandler(async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  }

  if (!token) {
    throw new ApiError(401, "Not authenticated. Please log in.");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new ApiError(401, "Access token expired.");
    }
    throw new ApiError(401, "Invalid access token.");
  }

  const user = await User.findById(decoded.sub);

  if (!user || user.isDeleted) {
    throw new ApiError(401, "User no longer exists.");
  }
  if (!user.isActive) {
    throw new ApiError(403, "Your account has been disabled. Contact your administrator.");
  }
  if (user.changedPasswordAfter(decoded.iat)) {
    throw new ApiError(401, "Password was recently changed. Please log in again.");
  }

  req.user = user;
  next();
});

module.exports = { protect };
