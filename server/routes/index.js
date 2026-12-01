const express = require("express");

// Include Routes
const usersRoute = require("./usersRoute");
const authRoute = require("./authRoute");
const profileRoute = require("./profileRoute");

const categoryRoute = require("./categoryRoute");
const clientsRoute = require("./clientsRoute");
const productsRoute = require("./productsRoute");
const orderRoute = require("./orderRoute");
const saleRoute = require("./saleRoute");
const shopRoute = require("./shopRoute");

const momoRoute = require("./momoRoute");
const paymentsRoute = require("./paymentsRoute");
const checkoutRoute = require("./checkoutRoute");

const suppliersRoute = require("./suppliersRoute");
const purchaseOrdersRoute = require("./purchaseOrdersRoute");
const shiftsRoute = require("./shiftsRoute");
const inventoryRoute = require("./inventoryRoute");

const router = express.Router();

router.get("/", (req, res) =>
  res.status(200).send({
    message: "Welcome to the eRetailShop Backend API",
  }),
);
//Authentication
router.use("/", authRoute);

//Features routes
router.use("/", usersRoute);
router.use("/", categoryRoute);
router.use("/", clientsRoute);
router.use("/", productsRoute);
router.use("/", orderRoute);
router.use("/", saleRoute);
router.use("/", profileRoute);
router.use("/", shopRoute);

//Payments
router.use("/", momoRoute);
router.use("/", paymentsRoute);
router.use("/", checkoutRoute);

//Purchasing
router.use("/", suppliersRoute);
router.use("/", purchaseOrdersRoute);

//Cashir
router.use("/", shiftsRoute);
router.use("/", inventoryRoute);
//Get routes path
//displayRoutes(router);
module.exports = router;
