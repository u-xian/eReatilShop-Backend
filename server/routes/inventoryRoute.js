const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const inventory = require("../controllers/inventoryController");
const adjustments = require("../controllers/adjustmentsController");
const counts = require("../controllers/stockCountsController");

const inventoryRoute = express.Router();

// 1 = store manager, 2 = inventory manager
const staff = [auth, profileCheck.allow(1, 2)];
const manager = [auth, profileCheck.isStoreManager];

// History and reports
inventoryRoute.get("/inventory/movements", staff, inventory.movements);
inventoryRoute.get("/inventory/summary", staff, inventory.summary);
inventoryRoute.get("/inventory/valuation", staff, inventory.valuation);
inventoryRoute.get("/inventory/low-stock", staff, inventory.lowStock);

// Adjustments: the inventory manager asks, the store manager decides big ones
inventoryRoute.get("/inventory/adjustments", staff, adjustments.list);
inventoryRoute.post("/inventory/adjustments", staff, adjustments.create);
inventoryRoute.get(
  "/inventory/adjustments/:adjustmentId",
  staff,
  adjustments.listById,
);
inventoryRoute.post(
  "/inventory/adjustments/:adjustmentId/approve",
  manager,
  adjustments.approve,
);
inventoryRoute.post(
  "/inventory/adjustments/:adjustmentId/reject",
  manager,
  adjustments.reject,
);

// Stock counts: staff count, the store manager approves
inventoryRoute.get("/inventory/counts", staff, counts.list);
inventoryRoute.post("/inventory/counts", staff, counts.open);
inventoryRoute.get("/inventory/counts/:countId", staff, counts.listById);
inventoryRoute.put(
  "/inventory/counts/:countId/items",
  staff,
  counts.enterCounts,
);
inventoryRoute.post(
  "/inventory/counts/:countId/approve",
  manager,
  counts.approve,
);
inventoryRoute.post("/inventory/counts/:countId/cancel", staff, counts.cancel);

module.exports = inventoryRoute;
