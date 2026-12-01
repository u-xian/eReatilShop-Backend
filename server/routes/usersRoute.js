const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");

const usersController = require("../controllers/usersController");

const usersRoute = express.Router();

usersRoute.get(
  "/user",
  [auth, profileCheck.isStoreManager],
  usersController.list,
);

usersRoute.get(
  "/user/:userId",
  [auth, profileCheck.isStoreManager],
  usersController.listById,
);

usersRoute.post(
  "/user",
  [auth, profileCheck.isStoreManager],
  usersController.create,
);

usersRoute.put(
  "/user/:userId",
  [auth, profileCheck.isStoreManager],
  usersController.update,
);

usersRoute.delete(
  "/user/:userId",
  [auth, profileCheck.isStoreManager],
  usersController.delete,
);

module.exports = usersRoute;
