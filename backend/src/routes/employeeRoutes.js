const express = require("express");
const router = express.Router();

const {
  getEmployees,
  getEmployeeById,
  updateEmployee,
  disableEmployee,
  activateEmployee,
  deleteEmployee,
  resetEmployeePassword,
} = require("../controllers/employeeController");

const { protect } = require("../middleware/authMiddleware");
const { restrictTo } = require("../middleware/roleMiddleware");

router.use(protect, restrictTo("master")); // whole module is Master-only

router.get("/", getEmployees);
router.get("/:id", getEmployeeById);
router.patch("/:id", updateEmployee);
router.patch("/:id/disable", disableEmployee);
router.patch("/:id/activate", activateEmployee);
router.delete("/:id", deleteEmployee);
router.post("/:id/reset-password", resetEmployeePassword);

module.exports = router;
