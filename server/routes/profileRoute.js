const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const profileController = require("../controllers/profileController");

const profileRoute = express.Router();

profileRoute.get(
  "/profile",
  [auth, profileCheck.isStoreManager],
  profileController.list,
);

profileRoute.get(
  "/profile/:profileId",
  [auth, profileCheck.isStoreManager],
  profileController.listById,
);

profileRoute.post(
  "/profile",
  [auth, profileCheck.isStoreManager],
  profileController.create,
);

profileRoute.put(
  "/profile/:profileId",
  [auth, profileCheck.isStoreManager],
  profileController.update,
);

profileRoute.delete(
  "/profile/:profileId",
  [auth, profileCheck.isStoreManager],
  profileController.delete,
);

module.exports = profileRoute;
