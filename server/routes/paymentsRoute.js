const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const paymentController = require("../controllers/paymentsController");

const paymentsRoute = express.Router();

paymentsRoute.post(
  "/payments/charge",
  [auth, profileCheck.allow(1, 3)],
  paymentController.charge,
);
paymentsRoute.get(
  "/payments/status/:orderId",
  [auth, profileCheck.allow(1, 3)],
  paymentController.status,
);
paymentsRoute.post("/payments/webhook", paymentController.webhook); // no token: Stripe signs it

module.exports = paymentsRoute;
