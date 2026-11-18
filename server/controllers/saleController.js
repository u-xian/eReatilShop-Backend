const _ = require("lodash");
const Sale = require("../models").Sale;
const { validate } = require("../models/sale");
const { wrapController } = require("../middleware/asyncHandler");

const saleController = {
  create: async (req, res) => {
    const { error, value } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    const sale = await Sale.create(
      _.pick(value, ["productId", "sales", "price", "discount", "orderId"]),
    );

    if (!sale) return res.status(404).send("Sale not created");
    res.status(200).json({ data: sale });
  },
  list: async (req, res) => {
    const sales = await Sale.findAll();
    if (!sales) return res.status(404).send("Sales  not found");
    res.status(200).json({ data: sales });
  },
  listById: async (req, res) => {
    const sale = await Sale.findByPk(req.params.saleId);
    if (!sale) return res.status(404).send("Sale not found");
    res.status(200).json({ data: sale });
  },
  update: async (req, res) => {
    let sale = await Sale.findByPk(req.params.saleId);
    if (!sale) return res.status(404).send("Sale not found");
    // Refund amounts were based on this line's price and discount.
    if (sale.refundedQuantity > 0)
      return res
        .status(409)
        .send("This sale has refunds and can no longer be changed.");

    // Keep the current discount when the request does not send one.
    const { error, value } = validate({
      discount: sale.discount,
      ...req.body,
    });
    if (error) return res.status(400).send(error.details[0].message);

    await sale.update(
      _.pick(value, ["productId", "sales", "price", "discount", "orderId"]),
    );
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "sale updated!" } });
  },
  delete: async (req, res) => {
    let sale = await Sale.findByPk(req.params.saleId);
    if (!sale) return res.status(404).send("sale not found");
    await sale.destroy();
    res.status(204).send("sale deleted");
  },
};

// Errors thrown by any handler go to middleware/errorHandler.js.
module.exports = wrapController(saleController);
