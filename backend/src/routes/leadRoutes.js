const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/leadController");

const { protect } = require("../middleware/authMiddleware");
const { restrictTo } = require("../middleware/roleMiddleware");
const { validate, createLeadRules, updateLeadRules, idParamRule } = require("../validators/leadValidators");

router.use(protect); // every lead route requires auth

// Master-only bulk & lifecycle operations
router.post("/bulk-assign", restrictTo("master"), bulkAssign);
router.post("/bulk-update", restrictTo("master"), bulkUpdate);
router.post("/bulk-delete", restrictTo("master"), bulkDelete);
router.post("/:id/restore", restrictTo("master"), idParamRule, validate, restoreLead);
router.post("/:id/archive", restrictTo("master"), idParamRule, validate, archiveLead);
router.patch("/:id/assign", restrictTo("master"), idParamRule, validate, assignLead);
router.delete("/:id", restrictTo("master"), idParamRule, validate, deleteLead);

// Master + Employee (scoped to assigned leads inside controller)
router.get("/", getLeads);
router.post("/", createLeadRules, validate, createLead);
router.get("/:id", idParamRule, validate, getLeadById);
router.patch("/:id", updateLeadRules, validate, updateLead);
router.post("/:id/notes", idParamRule, validate, addNote);

module.exports = router;
