const express = require("express");
const auth = require("../middleware/auth");
const authController = require("../controllers/authController");

const authRoute = express.Router();

authRoute.post("/auth", authController.auth);

// Logged-in users only, and only for their own account (checked in the controller).
authRoute.put("/auth/:userId", auth, authController.updateFirstLogin);

module.exports = authRoute;
