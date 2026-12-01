const { InventoryMovement, Products } = require("../models");
const AppError = require("../AppError");

const TYPES = ["initial", "sale", "refund", "purchase", "adjustment", "count"];

const stockService = {
  TYPES,
  move: async (
    t,
    { productId, quantity, type, reason, referenceType, referenceId, userId },
  ) => {
    if (!TYPES.includes(type))
      throw new AppError(500, `unknown stock movement type ${type}`);
    if (!Number.isInteger(quantity) || quantity === 0)
      throw new AppError(400, "quantity must be a whole number, not zero");

    const product = await Products.findByPk(productId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!product) throw new AppError(404, `product ${productId} not found`);

    const before = product.inventoryonhand;
    const after = before + quantity;
    if (after < 0)
      throw new AppError(
        409,
        `product ${productId} has only ${before} in stock`,
      );

    const changes = { inventoryonhand: after };

    if (type === "sale" || type === "refund")
      changes.inventoryshipped = product.inventoryshipped - quantity;
    await product.update(changes, { transaction: t });

    return InventoryMovement.create(
      {
        productId,
        type,
        quantity,
        quantityBefore: before,
        quantityAfter: after,
        reason: reason || null,
        referenceType: referenceType || null,
        referenceId: referenceId || null,
        userId: userId || null,
      },
      { transaction: t },
    );
  },

  recordInitial: async (product, userId, t) => {
    if (product.inventoryonhand === 0) return null;
    return InventoryMovement.create(
      {
        productId: product.id,
        type: "initial",
        quantity: product.inventoryonhand,
        quantityBefore: 0,
        quantityAfter: product.inventoryonhand,
        reason: "Starting inventory",
        referenceType: "product",
        referenceId: product.id,
        userId: userId || null,
      },
      { transaction: t },
    );
  },
};

module.exports = stockService;
