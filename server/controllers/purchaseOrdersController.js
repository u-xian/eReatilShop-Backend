const { PurchaseOrder, Supplier } = require("../models");
const {
  validateCreate,
  validateUpdate,
  validateReceive,
} = require("../models/purchaseorder");
const service = require("../services/purchaseOrderService");
const AppError = require("../AppError");

const STATUSES = ["draft", "ordered", "partial", "received", "cancelled"];

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const purchaseOrdersController = {
  create: async (req, res) => {
    const { error, value } = validateCreate(req.body);
    check(error);
    const order = await service.createPurchaseOrder(req.user.userid, value);
    res.status(201).json({ data: order });
  },
  list: async (req, res) => {
    const where = {};
    if (req.query.status) {
      if (!STATUSES.includes(req.query.status))
        throw new AppError(
          400,
          `status must be one of: ${STATUSES.join(", ")}`,
        );
      where.status = req.query.status;
    }
    if (req.query.supplierId) where.supplierId = Number(req.query.supplierId);

    const orders = await PurchaseOrder.findAll({
      where,
      include: [
        { model: Supplier, as: "supplier", attributes: ["id", "name"] },
      ],
      order: [["id", "DESC"]],
    });
    res.status(200).json({ data: orders });
  },
  listById: async (req, res) => {
    const order = await service.findFull(req.params.purchaseOrderId);
    res.status(200).json({ data: order });
  },
  suggestions: async (req, res) => {
    res.status(200).json({ data: await service.suggestions() });
  },

  update: async (req, res) => {
    const { error, value } = validateUpdate(req.body);
    check(error);
    const order = await service.updatePurchaseOrder(
      req.params.purchaseOrderId,
      value,
    );
    res.status(200).json({ data: order });
  },

  place: async (req, res) => {
    const order = await service.placePurchaseOrder(req.params.purchaseOrderId);
    res.status(200).json({ data: order });
  },

  receive: async (req, res) => {
    const { error, value } = validateReceive(req.body);
    check(error);
    const order = await service.receivePurchaseOrder(
      req.params.purchaseOrderId,
      value,
      req.user.userid,
    );
    res.status(200).json({ data: order });
  },

  cancel: async (req, res) => {
    const order = await service.cancelPurchaseOrder(req.params.purchaseOrderId);
    res.status(200).json({ data: order });
  },
};

module.exports = purchaseOrdersController;
