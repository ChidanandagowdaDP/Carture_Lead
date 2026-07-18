const mongoose = require("mongoose");

const LEAD_STATUSES = [
  "New",
  "Assigned",
  "Contacted",
  "Interested",
  "Demo Scheduled",
  "Demo Completed",
  "Payment Pending",
  "Completed",
  "Rejected",
  "Lost",
  "Duplicate",
  "Wrong Number",
  "Call Later",
  "No Response",
];

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const attachmentSchema = new mongoose.Schema(
  {
    fileName: String,
    url: String,
    fileType: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    // Core info
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, index: true },
    alternateMobile: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    pincode: { type: String, trim: true },
    company: { type: String, trim: true },

    productInterested: { type: String, trim: true },
    leadSource: { type: String, trim: true, default: "Other" },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },

    followUpDate: { type: Date, default: null },
    demoDate: { type: Date, default: null },

    paymentStatus: {
      type: String,
      enum: ["Not Applicable", "Pending", "Partial", "Received"],
      default: "Not Applicable",
    },
    paymentAmount: { type: Number, default: 0 },

    status: { type: String, enum: LEAD_STATUSES, default: "New", index: true },

    notes: [noteSchema],
    remarks: { type: String, trim: true },
    attachments: [attachmentSchema],

    // Duplicate handling
    isDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null },
    mergedInto: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null },

    // Audit / soft delete
    isArchived: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

leadSchema.index({ customerName: "text", mobile: "text", email: "text", company: "text" });
leadSchema.index({ createdAt: -1 });

leadSchema.statics.STATUSES = LEAD_STATUSES;

module.exports = mongoose.model("Lead", leadSchema);
