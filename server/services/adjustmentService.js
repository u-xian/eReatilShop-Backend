const { sequelize, Products, StockAdjustment } = require("../models");
const stockService = require("./stockService");
const { toId } = require("./queryHelpers");
const AppError = require("../AppError");

const MANAGER = 1;
const cents = (amount) => Math.round(Number(amount || 0) * 100);

function limitInCents() {
  const limit = Number(process.env.ADJUSTMENT_LIMIT);
  return Number.isFinite(limit) && limit >= 0 ? Math.round(limit * 100) : 10000;
}

async function apply(t, adjustment, deciderId) {
  const movement = await stockService.move(t, {
    productId: adjustment.productId,
    quantity: adjustment.quantity,
    type: "adjustment",
    reason: adjustment.note
      ? `${adjustment.reasonCode}: ${adjustment.note}`
      : adjustment.reasonCode,
    referenceType: "adjustment",
    referenceId: adjustment.id,
    userId: deciderId,
  });
  await adjustment.update(
    {
      status: "approved",
      decidedBy: deciderId,
      decidedAt: new Date(),
      movementId: movement.id,
    },
    { transaction: t },
  );
}

async function lockPending(t, id) {
  const adjustment = await StockAdjustment.findByPk(toId(id), {
    transaction: t,
    lock: t.LOCK.UPDATE,
  });
  if (!adjustment) throw new AppError(404, "adjustment not found");
  if (adjustment.status !== "pending")
    throw new AppError(409, `this adjustment is already ${adjustment.status}`);
  return adjustment;
}

const adjustmentService = {
  request: async (user, value) => {
    const product = await Products.findByPk(value.productId);
    if (!product) throw new AppError(404, "product not found");
    if (value.quantity < 0 && product.inventoryonhand + value.quantity < 0)
      throw new AppError(
        409,
        `product ${product.id} has only ${product.inventoryonhand} in stock`,
      );

    const cost = Math.abs(value.quantity) * cents(product.buyingPrice);
    const needsApproval =
      Number(user.profileid) !== MANAGER && cost > limitInCents();

    return sequelize.transaction(async (t) => {
      const adjustment = await StockAdjustment.create(
        {
          productId: product.id,
          quantity: value.quantity,
          reasonCode: value.reasonCode,
          note: value.note || null,
          value: cost / 100,
          status: "pending",
          requestedBy: user.userid,
        },
        { transaction: t },
      );
      if (!needsApproval) await apply(t, adjustment, user.userid);
      return adjustment;
    });
  },

  approve: async (user, id) => {
    return sequelize.transaction(async (t) => {
      const adjustment = await lockPending(t, id);
      await apply(t, adjustment, user.userid);
      return adjustment;
    });
  },

  reject: async (user, id, value) => {
    return sequelize.transaction(async (t) => {
      const adjustment = await lockPending(t, id);
      await adjustment.update(
        {
          status: "rejected",
          decidedBy: user.userid,
          decidedAt: new Date(),
          decisionNote: value.note || null,
        },
        { transaction: t },
      );
      return adjustment;
    });
  },

  list: async (query) => {
    const where = {};
    if (query.status) {
      if (!["pending", "approved", "rejected"].includes(query.status))
        throw new AppError(400, "status must be pending, approved or rejected");
      where.status = query.status;
    }
    if (query.productId) where.productId = toId(query.productId, "productId");
    return StockAdjustment.findAll({
      where,
      order: [["id", "DESC"]],
      limit: 200,
    });
  },

  get: async (id) => {
    const adjustment = await StockAdjustment.findByPk(toId(id));
    if (!adjustment) throw new AppError(404, "adjustment not found");
    return adjustment;
  },
};

module.exports = adjustmentService;
