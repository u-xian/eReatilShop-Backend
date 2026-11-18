const db = require("../models");
const { validate } = require("../models/refund");
const refundAmount = require("../services/refundAmount");
const { wrapController } = require("../middleware/asyncHandler");

const { sequelize, Sale, Order, Products, Refund } = db;

const refundController = {
  // POST /sale/:saleId/refund  { quantity, reason? }
  // Gives back the discounted amount paid for the items and puts them back in
  // stock. Everything happens in one transaction, with the sale row locked so
  // two refunds at the same time cannot refund the same items twice.
  create: async (req, res) => {
    const { error } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);
    const quantity = Number(req.body.quantity);

    const result = await sequelize.transaction(async (transaction) => {
      const sale = await Sale.findByPk(req.params.saleId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!sale) return { status: 404, message: "Sale not found" };

      const refundedBefore = sale.refundedQuantity;
      const remaining = sale.sales - refundedBefore;
      if (quantity > remaining)
        return {
          status: 409,
          message: `Only ${remaining} item(s) of this sale can still be refunded.`,
        };

      const order = await Order.findByPk(sale.orderId, { transaction });
      if (!order)
        return { status: 409, message: "The order of this sale no longer exists." };

      const product = await Products.findByPk(sale.productId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!product)
        return {
          status: 409,
          message: "The product no longer exists, so it cannot go back to stock.",
        };

      const alreadyRefundedAmount =
        (await Refund.sum("amount", { where: { saleId: sale.id }, transaction })) || 0;

      const amount = refundAmount({
        price: sale.price,
        sold: sale.sales,
        discount: sale.discount,
        alreadyRefundedQuantity: refundedBefore,
        alreadyRefundedAmount,
        quantity,
      });

      const refund = await Refund.create(
        {
          saleId: sale.id,
          orderId: sale.orderId,
          productId: sale.productId,
          quantity,
          amount,
          reason: req.body.reason || null,
          refundedBy: req.user.userid,
        },
        { transaction },
      );
      await sale.increment({ refundedQuantity: quantity }, { transaction });
      // Undo what PUT /products/updateproductcount did when the item was sold.
      await product.increment(
        { inventoryonhand: quantity, inventoryshipped: -quantity },
        { transaction },
      );
      await product.reload({ transaction });

      return {
        status: 200,
        data: {
          refund,
          sale: {
            id: sale.id,
            quantity: sale.sales,
            refundedQuantity: refundedBefore + quantity,
            remainingQuantity: remaining - quantity,
          },
          product: {
            id: product.id,
            inventoryonhand: product.inventoryonhand,
          },
        },
      };
    });

    if (result.status !== 200) return res.status(result.status).send(result.message);
    res.status(200).json({ data: result.data });
  },

  // GET /sale/:saleId/refunds
  listBySale: async (req, res) => {
    const sale = await Sale.findByPk(req.params.saleId);
    if (!sale) return res.status(404).send("Sale not found");
    const refunds = await Refund.findAll({
      where: { saleId: sale.id },
      order: [["createdAt", "ASC"]],
    });
    res.status(200).json({ data: refunds });
  },
};

// Errors thrown by any handler go to middleware/errorHandler.js.
module.exports = wrapController(refundController);
