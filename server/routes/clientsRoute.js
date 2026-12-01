const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const clientsController = require("../controllers/clientsController");

const clientsRoute = express.Router();

clientsRoute.get(
  "/clients",
  [auth, profileCheck.allow(1, 3)],
  clientsController.list,
);

clientsRoute.get(
  "/clients/:clientId",
  [auth, profileCheck.allow(1, 3)],
  clientsController.listById,
);

clientsRoute.post(
  "/clients",
  [auth, profileCheck.allow(1, 3)],
  clientsController.create,
);

clientsRoute.put(
  "/clients/:clientId",
  [auth, profileCheck.allow(1, 3)],
  clientsController.update,
);

clientsRoute.delete(
  "/clients/:clientId",
  [auth, profileCheck.isStoreManager],
  clientsController.delete,
);

module.exports = clientsRoute;
