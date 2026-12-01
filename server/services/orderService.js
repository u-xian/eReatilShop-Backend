const { sequelize, Products, Order, Sale, CashShift } = require("../models");
const { calculateTotals } = require("./totalsCalcul");
const { validateOrderBody } = require("../models/order");
const stockService = require("./stockService");
const AppError = require("../AppError");

// The only place that creates an order. POST /checkout and POST /order both
// come here, so an order always has the same fields and the same totals.
//
// body: { items: [{ productId, quantity }], customerId, deliveryAddress }
// userId: the logged-in user. He is the seller of the order.
//
// The prices and the taxes come from the database. Whatever price, tax or
// total the client sends is ignored.
async function createOrder(userId, body) {
  const { error, value } = validateOrderBody(body);
  if (error) throw new AppError(400, error.details[0].message);

  // the same product twice in the list counts as one line
  const wanted = new Map();
  for (const item of value.items)
    wanted.set(
      item.productId,
      (wanted.get(item.productId) || 0) + item.quantity,
    );

  const shift = await CashShift.findOne({ where: { userId, status: "open" } });
  if (!shift && process.env.REQUIRE_OPEN_SHIFT === "true")
    throw new AppError(409, "Open a shift before selling");

  return sequelize.transaction(async (t) => {
    // read the products (locked, in the same order each time) and check the stock
    const lines = [];
    for (const productId of [...wanted.keys()].sort((a, b) => a - b)) {
      const quantity = wanted.get(productId);

      const product = await Products.findByPk(productId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!product) throw new AppError(404, `product ${productId} not found`);
      if (product.inventoryonhand < quantity)
        throw new AppError(
          409,
          `product ${productId} has only ${product.inventoryonhand} in stock`,
        );

      lines.push({
        productId: product.id,
        quantity,
        price: product.sellingPrice,
        taxable: product.taxable,
      });
    }

    const totals = calculateTotals(lines);

    const order = await Order.create(
      {
        customerId: value.customerId,
        sellerId: userId,
        shiftId: shift ? shift.id : null,
        netPrice: totals.netPrice,
        gstTax: totals.gst,
        qstTax: totals.qst,
        totalTax: totals.tax,
        totalPrice: totals.totalPrice,
        orderStatus: true,
        deliveryAddress: value.deliveryAddress,
      },
      { transaction: t },
    );

    for (const line of lines) {
      await Sale.create(
        {
          orderId: order.id,
          productId: line.productId,
          quantity: line.quantity,
          price: line.price,
        },
        { transaction: t },
      );

      await stockService.move(t, {
        productId: line.productId,
        quantity: -line.quantity,
        type: "sale",
        reason: `Order ${order.orderNumber}`,
        referenceType: "order",
        referenceId: order.id,
        userId,
      });
    }

    return order;
  });
}

module.exports = { createOrder };
