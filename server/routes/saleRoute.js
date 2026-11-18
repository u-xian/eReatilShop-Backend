const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const saleController = require("../controllers/saleController");
const refundController = require("../controllers/refundController");

const saleRoute = express.Router();

saleRoute.get("/sale", [auth, profileCheck.allow(1, 3)], saleController.list);

saleRoute.get(
  "/sale/:saleId",
  [auth, profileCheck.allow(1, 3)],
  saleController.listById,
);

saleRoute.post(
  "/sale",
  [auth, profileCheck.allow(1, 3)],
  saleController.create,
);

saleRoute.put(
  "/sale/:saleId",
  [auth, profileCheck.isStoreManager],
  saleController.update,
);

saleRoute.delete(
  "/sale/:saleId",
  [auth, profileCheck.isStoreManager],
  saleController.delete,
);

// Refunds: same profiles that can record sales (store manager, cashier).
saleRoute.post(
  "/sale/:saleId/refund",
  [auth, profileCheck.allow(1, 3)],
  refundController.create,
);

saleRoute.get(
  "/sale/:saleId/refunds",
  [auth, profileCheck.allow(1, 3)],
  refundController.listBySale,
);

module.exports = saleRoute;
