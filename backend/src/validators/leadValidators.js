const { body, param, validationResult } = require("express-validator");
const ApiError = require("../utils/ApiError");
const Lead = require("../models/Lead");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new ApiError(422, "Validation failed", errors.array()));
  }
  next();
};

const createLeadRules = [
  body("customerName").trim().notEmpty().withMessage("Customer name is required"),
  body("mobile").trim().notEmpty().withMessage("Mobile number is required"),
  body("email").optional({ checkFalsy: true }).isEmail().withMessage("Invalid email"),
  body("priority").optional().isIn(["Low", "Medium", "High"]),
  body("status").optional().isIn(Lead.STATUSES),
];

const updateLeadRules = [
  param("id").isMongoId().withMessage("Invalid lead id"),
  body("email").optional({ checkFalsy: true }).isEmail().withMessage("Invalid email"),
  body("priority").optional().isIn(["Low", "Medium", "High"]),
  body("status").optional().isIn(Lead.STATUSES),
];

const idParamRule = [param("id").isMongoId().withMessage("Invalid id")];

module.exports = { validate, createLeadRules, updateLeadRules, idParamRule };
