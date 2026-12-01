const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const checkoutController = require("../controllers/checkoutController");

const checkoutRoute = express.Router();

checkoutRoute.post(
  "/checkout",
  [auth, profileCheck.allow(1, 3)],
  checkoutController.create,
);

module.exports = checkoutRoute;
