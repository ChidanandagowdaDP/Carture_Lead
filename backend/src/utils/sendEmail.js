const nodemailer = require("nodemailer");
const logger = require("./logger");

const isSmtpConfigured =
  process.env.SMTP_HOST &&
  process.env.SMTP_HOST !== "smtp.example.com" &&
  process.env.SMTP_USER &&
  process.env.SMTP_USER !== "your_smtp_user";

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      connectionTimeout: 5000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    logger.warn(`Email skipped (SMTP not configured): ${subject} -> ${to}`);
    return;
  }
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
    });
  } catch (err) {
    logger.error(`Email send failed to ${to}: ${err.message}`);
  }
};

module.exports = sendEmail;
