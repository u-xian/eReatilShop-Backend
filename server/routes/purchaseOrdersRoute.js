const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const controller = require("../controllers/purchaseOrdersController");

const purchaseOrdersRoute = express.Router();
const staff = [auth, profileCheck.allow(1, 2)]; // store and inventory managers

purchaseOrdersRoute.get("/purchase-orders", staff, controller.list);
// before /:purchaseOrderId, or "suggestions" would be taken as an id
purchaseOrdersRoute.get(
  "/purchase-orders/suggestions",
  staff,
  controller.suggestions,
);
purchaseOrdersRoute.get(
  "/purchase-orders/:purchaseOrderId",
  staff,
  controller.listById,
);
purchaseOrdersRoute.post("/purchase-orders", staff, controller.create);
purchaseOrdersRoute.put(
  "/purchase-orders/:purchaseOrderId",
  staff,
  controller.update,
);
purchaseOrdersRoute.post(
  "/purchase-orders/:purchaseOrderId/place",
  staff,
  controller.place,
);
purchaseOrdersRoute.post(
  "/purchase-orders/:purchaseOrderId/receive",
  staff,
  controller.receive,
);
purchaseOrdersRoute.post(
  "/purchase-orders/:purchaseOrderId/cancel",
  staff,
  controller.cancel,
);

module.exports = purchaseOrdersRoute;
