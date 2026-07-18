const mongoose = require("mongoose");

// Each document = one active session/device. Enables multi-device login,
// per-session revocation, and "logout all devices".
const refreshTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true }, // never store raw token
    userAgent: { type: String },
    ip: { type: String },
    rememberMe: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
