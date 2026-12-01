const express = require("express");
const logger = require("morgan");
const cors = require("cors");
const indexRouter = require("./server/routes");
const errorHandler = require("./server/middleware/errorHandler");

// Set up the express app
const app = express();

app.use(cors());

// Log requests to the console.
app.use(logger("dev"));

app.use("/api/v1/payments/webhook", express.raw({ type: "application/json" }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  req.body = req.body || {};
  next();
});

app.use("/api/v1", indexRouter);

// Must come after all routes.
app.use(errorHandler);

module.exports = app;
