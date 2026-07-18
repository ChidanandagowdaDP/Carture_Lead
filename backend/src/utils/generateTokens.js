const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const generateAccessToken = (user) => {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m" }
  );
};

// Raw refresh token is only ever sent to the client (as an httpOnly cookie).
// We store only its SHA-256 hash in the DB so a DB leak can't be replayed.
const generateRefreshToken = () => {
  const raw = crypto.randomBytes(48).toString("hex");
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hash };
};

const hashToken = (raw) => crypto.createHash("sha256").update(raw).digest("hex");

module.exports = { generateAccessToken, generateRefreshToken, hashToken };
