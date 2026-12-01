const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const productsController = require("../controllers/productsController");

const productsRoute = express.Router();

productsRoute.get("/products", auth, productsController.list);

productsRoute.get("/products/:productId", auth, productsController.listById);

productsRoute.get(
  "/products/categ/:categId",
  auth,
  productsController.listByCateg,
);

productsRoute.post(
  "/products",
  [auth, profileCheck.allow(1, 2)],
  productsController.create,
);

productsRoute.put(
  "/products/updateproductcount/:productId",
  [auth, profileCheck.allow(1, 2)],
  productsController.updateProductCount,
);

productsRoute.put(
  "/products/:productId",
  [auth, profileCheck.allow(1, 2)],
  productsController.update,
);

productsRoute.delete(
  "/products/:productId",
  [auth, profileCheck.isStoreManager],
  productsController.delete,
);

module.exports = productsRoute;
