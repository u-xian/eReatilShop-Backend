const { Order, Payment } = require("../models");
const { getProvider, byName } = require("./payments");
const AppError = require("../AppError");

async function updateOrder(orderId) {
  const payments = await Payment.findAll({ where: { orderId } });
  const paid = payments.find((p) => p.status === "paid");

  let status = "unpaid";
  if (paid) status = "paid";
  else if (payments.some((p) => p.status === "pending")) status = "pending";
  else if (payments.length > 0) status = "failed";

  await Order.update(
    { paymentStatus: status, paidAt: paid ? paid.paidAt : null },
    { where: { id: orderId } },
  );
}

async function applyResult(payment, status, reason) {
  if (payment.status === "paid" || payment.status === status) return payment;

  await payment.update({
    status,
    failureReason: status === "failed" ? reason || null : null,
    paidAt: status === "paid" ? new Date() : null,
  });
  await updateOrder(payment.orderId);
  return payment;
}

async function startPayment(order, { method = "card", phone } = {}) {
  const provider = getProvider(method);

  if (order.paymentStatus === "paid")
    throw new AppError(409, "Order already paid");

  if (method === "cash" && !order.shiftId)
    throw new AppError(
      409,
      "Cash is taken only for an order made during a shift",
    );

  const waiting = await Payment.findOne({
    where: { orderId: order.id, status: "pending" },
  });
  if (waiting)
    throw new AppError(409, "A payment for this order is already in progress");

  const payment = await Payment.create({
    orderId: order.id,
    method,
    provider: provider.name,
    amount: order.totalPrice,
    currency: provider.currency(),
    status: "pending",
  });
  await updateOrder(order.id);

  let result;
  try {
    result = await provider.createPayment(order, {
      paymentId: payment.id,
      phone,
      method,
    });
  } catch (err) {
    console.error(`payment ${payment.id} failed:`, err.message);
    await applyResult(payment, "failed", "provider error");
    throw new AppError(502, "payment service error, try again");
  }

  await payment.update({ reference: result.reference });
  await applyResult(payment, result.status);
  return { payment, clientSecret: result.clientSecret };
}

async function refreshPayment(payment) {
  if (payment.status !== "pending" || !payment.reference) return payment;

  let result;
  try {
    result = await byName(payment.provider).getStatus(payment.reference);
  } catch (err) {
    console.error(`status of payment ${payment.id} failed:`, err.message);
    throw new AppError(502, "payment service error, try again");
  }
  return applyResult(payment, result.status, result.reason);
}

module.exports = { startPayment, refreshPayment, applyResult };
