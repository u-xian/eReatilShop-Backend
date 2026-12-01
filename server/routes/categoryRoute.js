const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const categoryController = require("../controllers/categoryController");

const categoryRoute = express.Router();

categoryRoute.get("/category", auth, categoryController.list);

categoryRoute.get("/category/:categoryId", auth, categoryController.listById);

categoryRoute.post(
  "/category",
  [auth, profileCheck.allow(1, 2)],
  categoryController.create,
);

categoryRoute.put(
  "/category/:categoryId",
  [auth, profileCheck.allow(1, 2)],
  categoryController.update,
);

categoryRoute.delete(
  "/category/:categoryId",
  [auth, profileCheck.isStoreManager],
  categoryController.delete,
);

module.exports = categoryRoute;
