const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const suppliersController = require("../controllers/suppliersController");

const suppliersRoute = express.Router();

// 1 = store manager, 2 = inventory manager
suppliersRoute.get(
  "/suppliers",
  [auth, profileCheck.allow(1, 2)],
  suppliersController.list,
);
suppliersRoute.get(
  "/suppliers/:supplierId",
  [auth, profileCheck.allow(1, 2)],
  suppliersController.listById,
);
suppliersRoute.post(
  "/suppliers",
  [auth, profileCheck.allow(1, 2)],
  suppliersController.create,
);
suppliersRoute.put(
  "/suppliers/:supplierId",
  [auth, profileCheck.allow(1, 2)],
  suppliersController.update,
);
suppliersRoute.delete(
  "/suppliers/:supplierId",
  [auth, profileCheck.isStoreManager],
  suppliersController.delete,
);

module.exports = suppliersRoute;
