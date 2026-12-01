const _ = require("lodash");
const Order = require("../models").Order;
const { validateOrderUpdate } = require("../models/order");
const { createOrder } = require("../services/orderService");
const AppError = require("../AppError");

const orderController = {
  create: async (req, res) => {
    const order = await createOrder(req.user.userid, req.body);
    res.status(201).json({ data: order });
  },
  list: async (req, res) => {
    const orders = await Order.findAll();
    if (!orders) return res.status(404).send("Orders  not found");
    res.status(200).json({ data: orders });
  },
  listById: async (req, res) => {
    const order = await Order.findByPk(req.params.orderId);
    if (!order) return res.status(404).send("Order not found");
    res.status(200).json({ data: order });
  },
  // PUT /order/:orderId  only customerId, deliveryAddress and orderStatus
  update: async (req, res) => {
    const { error } = validateOrderUpdate(req.body);
    if (error) throw new AppError(400, error.details[0].message);

    let order = await Order.findByPk(req.params.orderId);
    if (!order) return res.status(404).send("Order not found");
    await order.update(
      _.pick(req.body, ["customerId", "deliveryAddress", "orderStatus"]),
    );
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "Order updated!" } });
  },
  delete: async (req, res) => {
    let order = await Order.findByPk(req.params.orderId);
    if (!order) return res.status(404).send("Order not found");
    await order.destroy();
    res.status(204).send("Order deleted");
  },
};

// Errors thrown by any handler go to middleware/errorHandler.js.
module.exports = orderController;
