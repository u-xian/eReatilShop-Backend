const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const shiftsController = require("../controllers/shiftsController");

const shiftsRoute = express.Router();

// 1 = store manager, 3 = cashier. The service checks that a cashier
// uses only his own shifts.
const staff = [auth, profileCheck.allow(1, 3)];

shiftsRoute.post("/shifts/open", staff, shiftsController.open);
shiftsRoute.get("/shifts", staff, shiftsController.list);
// before /shifts/:shiftId, or "report" would be taken as an id
shiftsRoute.get(
  "/shifts/report",
  [auth, profileCheck.isStoreManager],
  shiftsController.dayReport,
);
// :shiftId is a number, or "current" for the open shift of the logged-in user
shiftsRoute.get("/shifts/:shiftId", staff, shiftsController.listById);
shiftsRoute.post("/shifts/:shiftId/cash", staff, shiftsController.addMovement);
shiftsRoute.post("/shifts/:shiftId/close", staff, shiftsController.close);

module.exports = shiftsRoute;
