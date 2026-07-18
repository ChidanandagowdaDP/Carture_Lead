// Run once to bootstrap the first Master (admin) account:
//   npm run seed
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const logger = require("./logger");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const email = process.env.MASTER_EMAIL;
  const existing = await User.findOne({ email });

  if (existing) {
    logger.info(`Master account already exists for ${email}`);
    process.exit(0);
  }

  const master = await User.create({
    name: process.env.MASTER_NAME || "Super Admin",
    email,
    password: process.env.MASTER_PASSWORD,
    role: "master",
    isActive: true,
    isEmailVerified: true,
  });

  logger.info(`Master account created: ${master.email}`);
  process.exit(0);
})().catch((err) => {
  logger.error(`Seed failed: ${err.message}`);
  process.exit(1);
});
