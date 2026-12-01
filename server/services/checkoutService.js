const { createOrder } = require("./orderService");
const { startPayment } = require("./paymentService");
const { validateChoice } = require("../models/payments");
const { CashShift } = require("../models/cashshift");
const AppError = require("../AppError");

// Order and payment in one call.
// body: { items, customerId, deliveryAddress, paymentMethod: "card" | "momo", phone }
async function checkout(userId, body) {
  // 1. how the client wants to pay. Checked first: a bad choice creates no order
  const { error, value: pay } = validateChoice({
    method: body.paymentMethod,
    phone: body.phone,
  });
  if (error) throw new AppError(400, error.details[0].message);

  if (pay.method === "cash") {
    const shift = await CashShift.findOne({
      where: { userId, status: "open" },
    });
    if (!shift) throw new AppError(409, "Open a shift before taking cash");
  }

  // 2. the order, with its sale lines and its totals
  const order = await createOrder(userId, body);

  // 3. start the payment (card or MoMo). It is saved in the Payments table
  const { payment, clientSecret } = await startPayment(order, pay);

  // 4. return
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    totalPrice: order.totalPrice,
    paymentId: payment.id,
    method: payment.method,
    reference: payment.reference,
    status: payment.status,
    clientSecret,
  };
}

module.exports = { checkout };
