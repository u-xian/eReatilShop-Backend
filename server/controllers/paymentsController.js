const { Order, Payments } = require("../models");
const { validateCharge } = require("../models/payments");
const paymentService = require("../services/paymentService");
const { byName } = require("../services/payments");
const AppError = require("../AppError");

const show = (p) => ({
  id: p.id,
  orderId: p.orderId,
  method: p.method,
  status: p.status,
  amount: p.amount,
  currency: p.currency,
  reference: p.reference,
  paidAt: p.paidAt,
});

async function findOrder(req, orderId) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, "Order not found");
  if (req.user.profileid === 3 && order.sellerId !== req.user.userid)
    throw new AppError(403, "Access denied");
  return order;
}

const paymentsController = {
  charge: async (req, res) => {
    const { error, value } = validateCharge(req.body);
    if (error) throw new AppError(400, error.details[0].message);

    const order = await findOrder(req, value.orderId);
    const { payment, clientSecret } = await paymentService.startPayment(
      order,
      value,
    );
    res.status(200).json({ data: { ...show(payment), clientSecret } });
  },

  status: async (req, res) => {
    const order = await findOrder(req, req.params.orderId);
    let payment = await Payments.findOne({
      where: { orderId: order.id },
      order: [["id", "DESC"]],
    });
    if (!payment) return res.status(200).json({ data: { status: "unpaid" } });

    payment = await paymentService.refreshPayment(payment);
    res.status(200).json({ data: show(payment) });
  },

  listByOrder: async (req, res) => {
    const order = await findOrder(req, req.params.orderId);
    const payments = await Payments.findAll({
      where: { orderId: order.id },
      order: [["id", "ASC"]],
    });
    res.status(200).json({ data: payments.map(show) });
  },

  webhook: async (req, res) => {
    let result;
    try {
      result = byName("stripe").parseWebhook(req.body, req.headers);
    } catch (e) {
      return res.status(400).send("Invalid signature");
    }
    if (result) {
      const payment = await Payments.findOne({
        where: { provider: "stripe", reference: result.reference },
      });
      if (payment) await paymentService.applyResult(payment, result.status);
    }
    res.status(200).send("ok");
  },

  momoCallback: async (req, res) => {
    const id = Number(req.body.externalId);
    if (Number.isInteger(id)) {
      const payment = await Payments.findOne({
        where: { id, method: "momo", status: "pending" },
      });
      if (payment) await paymentService.refreshPayment(payment);
    }
    res.status(200).send("ok");
  },
};

module.exports = paymentsController;
