const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const Lead = require("../models/Lead");
const logActivity = require("../utils/logActivity");

// Escape user-supplied strings before using them in RegExp to prevent
// ReDoS and regex syntax errors (e.g. unmatched brackets).
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Employees only ever see leads assigned to them; Master sees everything.
const scopeToRole = (req, baseFilter = {}) => {
  const filter = { ...baseFilter, isDeleted: false };
  if (req.user.role === "employee") {
    filter.assignedTo = req.user._id;
  }
  return filter;
};

// @desc    Create a lead
// @route   POST /api/v1/leads
const createLead = asyncHandler(async (req, res) => {
  const payload = { ...req.body, createdBy: req.user._id };

  // Employees may only create leads assigned to themselves
  if (req.user.role === "employee") {
    payload.assignedTo = req.user._id;
  }

  const lead = await Lead.create(payload);

  await logActivity({
    req,
    userId: req.user._id,
    action: "LEAD_CREATED",
    module: "Lead",
    targetId: lead._id,
    newValue: lead.toObject(),
  });

  res.status(201).json({ success: true, data: { lead } });
});

// @desc    Get leads with search, filters, sorting, pagination
// @route   GET /api/v1/leads
const getLeads = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    sortBy = "createdAt",
    sortOrder = "desc",
    search,
    status,
    priority,
    source,
    assignedTo,
    city,
    paymentStatus,
    archived,
    dateFrom,
    dateTo,
  } = req.query;

  const filter = scopeToRole(req);

  if (archived !== undefined) filter.isArchived = archived === "true";
  else filter.isArchived = false;

  if (status) filter.status = Array.isArray(status) ? { $in: status } : status;
  if (priority) filter.priority = priority;
  if (source) filter.leadSource = new RegExp(escapeRegex(source), "i");
  if (city) filter.city = new RegExp(escapeRegex(city), "i");
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (assignedTo && req.user.role === "master") filter.assignedTo = assignedTo;

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) filter.createdAt.$lte = new Date(dateTo);
  }

  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { customerName: new RegExp(safeSearch, "i") },
      { mobile: new RegExp(safeSearch, "i") },
      { email: new RegExp(safeSearch, "i") },
      { company: new RegExp(safeSearch, "i") },
    ];
  }

  const pageNum = Math.max(Number(page), 1);
  const limitNum = Math.min(Math.max(Number(limit), 1), 100);
  const skip = (pageNum - 1) * limitNum;
  const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Lead.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      leads,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    },
  });
});

// @desc    Get single lead
// @route   GET /api/v1/leads/:id
const getLeadById = asyncHandler(async (req, res) => {
  const filter = scopeToRole(req, { _id: req.params.id });
  const lead = await Lead.findOne(filter)
    .populate("assignedTo", "name email")
    .populate("createdBy", "name email")
    .populate("notes.addedBy", "name");

  if (!lead) throw new ApiError(404, "Lead not found.");
  res.status(200).json({ success: true, data: { lead } });
});

// @desc    Update a lead (also logs status transitions)
// @route   PATCH /api/v1/leads/:id
const updateLead = asyncHandler(async (req, res) => {
  const filter = scopeToRole(req, { _id: req.params.id });
  const lead = await Lead.findOne(filter);
  if (!lead) throw new ApiError(404, "Lead not found.");

  // Employees cannot reassign leads or change priority unless permitted (kept simple: block reassignment)
  const restrictedFields = req.user.role === "employee" ? ["assignedTo", "createdBy"] : ["createdBy"];
  restrictedFields.forEach((field) => delete req.body[field]);

  const oldValue = lead.toObject();
  const previousStatus = lead.status;

  Object.assign(lead, req.body, { updatedBy: req.user._id });
  await lead.save();

  if (req.body.status && req.body.status !== previousStatus) {
    await logActivity({
      req,
      userId: req.user._id,
      action: "LEAD_STATUS_CHANGED",
      module: "Lead",
      targetId: lead._id,
      oldValue: { status: previousStatus },
      newValue: { status: lead.status },
    });
  }

  await logActivity({
    req,
    userId: req.user._id,
    action: "LEAD_UPDATED",
    module: "Lead",
    targetId: lead._id,
    oldValue,
    newValue: lead.toObject(),
  });

  res.status(200).json({ success: true, data: { lead } });
});

// @desc    Add a note/remark to a lead
// @route   POST /api/v1/leads/:id/notes
const addNote = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) throw new ApiError(400, "Note text is required.");

  const filter = scopeToRole(req, { _id: req.params.id });
  const lead = await Lead.findOne(filter);
  if (!lead) throw new ApiError(404, "Lead not found.");

  lead.notes.push({ text, addedBy: req.user._id });
  lead.updatedBy = req.user._id;
  await lead.save();

  await logActivity({ req, userId: req.user._id, action: "LEAD_NOTE_ADDED", module: "Lead", targetId: lead._id, newValue: { text } });

  res.status(201).json({ success: true, data: { lead } });
});

// @desc    Assign / reassign a lead (Master only)
// @route   PATCH /api/v1/leads/:id/assign
const assignLead = asyncHandler(async (req, res) => {
  const { employeeId } = req.body;
  if (!employeeId) throw new ApiError(400, "employeeId is required.");

  const lead = await Lead.findOne({ _id: req.params.id, isDeleted: false });
  if (!lead) throw new ApiError(404, "Lead not found.");

  const oldAssignee = lead.assignedTo;
  lead.assignedTo = employeeId;
  lead.status = lead.status === "New" ? "Assigned" : lead.status;
  lead.updatedBy = req.user._id;
  await lead.save();

  await logActivity({
    req,
    userId: req.user._id,
    action: "LEAD_ASSIGNED",
    module: "Lead",
    targetId: lead._id,
    oldValue: { assignedTo: oldAssignee },
    newValue: { assignedTo: employeeId },
  });

  res.status(200).json({ success: true, data: { lead } });
});

// @desc    Bulk assign leads (Master only)
// @route   POST /api/v1/leads/bulk-assign
const bulkAssign = asyncHandler(async (req, res) => {
  const { leadIds, employeeId } = req.body;
  if (!Array.isArray(leadIds) || leadIds.length === 0) throw new ApiError(400, "leadIds array is required.");
  if (!employeeId) throw new ApiError(400, "employeeId is required.");

  const result = await Lead.updateMany(
    { _id: { $in: leadIds }, isDeleted: false },
    { assignedTo: employeeId, updatedBy: req.user._id }
  );

  await logActivity({
    req,
    userId: req.user._id,
    action: "LEAD_BULK_ASSIGNED",
    module: "Lead",
    newValue: { leadIds, employeeId, matched: result.matchedCount },
  });

  res.status(200).json({ success: true, data: { matched: result.matchedCount, modified: result.modifiedCount } });
});

// @desc    Bulk update status (Master only)
// @route   POST /api/v1/leads/bulk-update
const bulkUpdate = asyncHandler(async (req, res) => {
  const { leadIds, updates } = req.body;
  if (!Array.isArray(leadIds) || leadIds.length === 0) throw new ApiError(400, "leadIds array is required.");
  if (!updates || typeof updates !== "object") throw new ApiError(400, "updates object is required.");

  const result = await Lead.updateMany(
    { _id: { $in: leadIds }, isDeleted: false },
    { ...updates, updatedBy: req.user._id }
  );

  await logActivity({
    req,
    userId: req.user._id,
    action: "LEAD_BULK_UPDATED",
    module: "Lead",
    newValue: { leadIds, updates, matched: result.matchedCount },
  });

  res.status(200).json({ success: true, data: { matched: result.matchedCount, modified: result.modifiedCount } });
});

// @desc    Soft delete (Master only)
// @route   DELETE /api/v1/leads/:id
const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, isDeleted: false });
  if (!lead) throw new ApiError(404, "Lead not found.");

  lead.isDeleted = true;
  lead.deletedAt = new Date();
  lead.updatedBy = req.user._id;
  await lead.save();

  await logActivity({ req, userId: req.user._id, action: "LEAD_DELETED", module: "Lead", targetId: lead._id });

  res.status(200).json({ success: true, message: "Lead deleted (soft delete)." });
});

// @desc    Bulk soft delete (Master only)
// @route   POST /api/v1/leads/bulk-delete
const bulkDelete = asyncHandler(async (req, res) => {
  const { leadIds } = req.body;
  if (!Array.isArray(leadIds) || leadIds.length === 0) throw new ApiError(400, "leadIds array is required.");

  const result = await Lead.updateMany(
    { _id: { $in: leadIds }, isDeleted: false },
    { isDeleted: true, deletedAt: new Date(), updatedBy: req.user._id }
  );

  await logActivity({ req, userId: req.user._id, action: "LEAD_BULK_DELETED", module: "Lead", newValue: { leadIds } });

  res.status(200).json({ success: true, data: { modified: result.modifiedCount } });
});

// @desc    Restore a soft-deleted / archived lead (Master only)
// @route   POST /api/v1/leads/:id/restore
const restoreLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new ApiError(404, "Lead not found.");

  lead.isDeleted = false;
  lead.deletedAt = null;
  lead.isArchived = false;
  lead.updatedBy = req.user._id;
  await lead.save();

  await logActivity({ req, userId: req.user._id, action: "LEAD_RESTORED", module: "Lead", targetId: lead._id });

  res.status(200).json({ success: true, data: { lead } });
});

// @desc    Archive a lead (Master only)
// @route   POST /api/v1/leads/:id/archive
const archiveLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, isDeleted: false });
  if (!lead) throw new ApiError(404, "Lead not found.");

  lead.isArchived = true;
  lead.updatedBy = req.user._id;
  await lead.save();

  await logActivity({ req, userId: req.user._id, action: "LEAD_ARCHIVED", module: "Lead", targetId: lead._id });

  res.status(200).json({ success: true, data: { lead } });
});

module.exports = {
  createLead,
  getLeads,
  getLeadById,
  updateLead,
  addNote,
  assignLead,
  bulkAssign,
  bulkUpdate,
  deleteLead,
  bulkDelete,
  restoreLead,
  archiveLead,
};
