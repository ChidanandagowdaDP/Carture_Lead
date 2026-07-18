const crypto = require("crypto");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const logActivity = require("../utils/logActivity");
const sendEmail = require("../utils/sendEmail");

// @desc    List employees (Master only)
// @route   GET /api/v1/employees
const getEmployees = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, isActive, team } = req.query;

  const filter = { role: "employee", isDeleted: false };
  if (isActive !== undefined) filter.isActive = isActive === "true";
  if (team) filter.team = team;
  if (search) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ name: new RegExp(safeSearch, "i") }, { email: new RegExp(safeSearch, "i") }];
  }

  const pageNum = Math.max(Number(page), 1);
  const limitNum = Math.min(Math.max(Number(limit), 1), 100);

  const [employees, total] = await Promise.all([
    User.find(filter)
      .select("-password")
      .populate("manager", "name email")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: { employees, pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } },
  });
});

// @desc    Get single employee
// @route   GET /api/v1/employees/:id
const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await User.findOne({ _id: req.params.id, role: "employee", isDeleted: false })
    .select("-password")
    .populate("manager", "name email");
  if (!employee) throw new ApiError(404, "Employee not found.");
  res.status(200).json({ success: true, data: { employee } });
});

// @desc    Update employee profile / team / manager
// @route   PATCH /api/v1/employees/:id
const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await User.findOne({ _id: req.params.id, role: "employee", isDeleted: false });
  if (!employee) throw new ApiError(404, "Employee not found.");

  const allowedFields = ["name", "phone", "team", "manager", "profileImage"];
  const oldValue = employee.toObject();

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) employee[field] = req.body[field];
  });

  await employee.save();

  await logActivity({
    req,
    userId: req.user._id,
    action: "EMPLOYEE_UPDATED",
    module: "Employee",
    targetId: employee._id,
    oldValue,
    newValue: employee.toObject(),
  });

  res.status(200).json({ success: true, data: { employee: employee.toSafeObject() } });
});

// @desc    Disable employee (blocks login, keeps data)
// @route   PATCH /api/v1/employees/:id/disable
const disableEmployee = asyncHandler(async (req, res) => {
  const employee = await User.findOne({ _id: req.params.id, role: "employee", isDeleted: false });
  if (!employee) throw new ApiError(404, "Employee not found.");

  employee.isActive = false;
  await employee.save();
  await RefreshToken.updateMany({ user: employee._id }, { revoked: true, revokedAt: new Date() });

  await logActivity({ req, userId: req.user._id, action: "EMPLOYEE_DISABLED", module: "Employee", targetId: employee._id });

  res.status(200).json({ success: true, message: "Employee disabled." });
});

// @desc    Activate employee
// @route   PATCH /api/v1/employees/:id/activate
const activateEmployee = asyncHandler(async (req, res) => {
  const employee = await User.findOne({ _id: req.params.id, role: "employee", isDeleted: false });
  if (!employee) throw new ApiError(404, "Employee not found.");

  employee.isActive = true;
  await employee.save();

  await logActivity({ req, userId: req.user._id, action: "EMPLOYEE_ACTIVATED", module: "Employee", targetId: employee._id });

  res.status(200).json({ success: true, message: "Employee activated." });
});

// @desc    Soft-delete employee
// @route   DELETE /api/v1/employees/:id
const deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await User.findOne({ _id: req.params.id, role: "employee", isDeleted: false });
  if (!employee) throw new ApiError(404, "Employee not found.");

  employee.isDeleted = true;
  employee.isActive = false;
  await employee.save();
  await RefreshToken.updateMany({ user: employee._id }, { revoked: true, revokedAt: new Date() });

  await logActivity({ req, userId: req.user._id, action: "EMPLOYEE_DELETED", module: "Employee", targetId: employee._id });

  res.status(200).json({ success: true, message: "Employee deleted." });
});

// @desc    Master resets an employee's password and emails them a temporary one
// @route   POST /api/v1/employees/:id/reset-password
const resetEmployeePassword = asyncHandler(async (req, res) => {
  const employee = await User.findOne({ _id: req.params.id, role: "employee", isDeleted: false });
  if (!employee) throw new ApiError(404, "Employee not found.");

  const tempPassword = crypto.randomBytes(6).toString("hex"); // 12-char temp password
  employee.password = tempPassword;
  await employee.save();
  await RefreshToken.updateMany({ user: employee._id }, { revoked: true, revokedAt: new Date() });

  try {
    await sendEmail({
      to: employee.email,
      subject: "Your password has been reset",
      html: `<p>Hi ${employee.name},</p><p>Your temporary password is: <b>${tempPassword}</b></p><p>Please log in and change it immediately.</p>`,
    });
  } catch (err) {
    // Still return success since the password was reset; admin can relay it manually if email fails.
  }

  await logActivity({ req, userId: req.user._id, action: "EMPLOYEE_PASSWORD_RESET", module: "Employee", targetId: employee._id });

  res.status(200).json({ success: true, message: "Password reset. Temporary password emailed to employee." });
});

module.exports = {
  getEmployees,
  getEmployeeById,
  updateEmployee,
  disableEmployee,
  activateEmployee,
  deleteEmployee,
  resetEmployeePassword,
};
