const { Op } = require("sequelize");
const {
  sequelize,
  Supplier,
  PurchaseOrder,
  PurchaseOrderItem,
  Products,
} = require("../models");
const stockService = require("./stockService");
const AppError = require("../AppError");

// A purchase order is what we send to a supplier to buy stock.
// Life of a purchase order:
//   draft     -> can still be changed
//   ordered   -> sent to the supplier, nothing arrived yet
//   partial   -> some of the products arrived
//   received  -> everything arrived
//   cancelled -> stopped before anything arrived

// What the routes send back: the order with its supplier and its lines.
const FULL = [
  { model: Supplier, as: "supplier" },
  {
    model: PurchaseOrderItem,
    as: "items",
    include: [
      {
        model: Products,
        as: "product",
        attributes: ["id", "productname", "productnumber"],
      },
    ],
  },
];

const purchaseOrderService = {
  findFull: async (id) => {
    const order = PurchaseOrder.findByPk(id, {
      include: FULL,
      order: [[{ model: PurchaseOrderItem, as: "items" }, "id", "ASC"]],
    });
    if (!order) throw new AppError(404, "purchase order not found");
    return order;
  },

  // Total of the lines, in cents so that there is no rounding problem.
  totalOf: (lines) => {
    let cents = 0;
    for (const line of lines)
      cents += line.quantity * Math.round(line.unitCost * 100);
    return cents / 100;
  },

  // The same product twice in the list counts as one line (the last cost wins).
  mergeLines: (lines) => {
    const byProduct = new Map();
    for (const line of lines) {
      const old = byProduct.get(line.productId);
      byProduct.set(line.productId, {
        productId: line.productId,
        quantity: (old ? old.quantity : 0) + line.quantity,
        unitCost: line.unitCost,
      });
    }
    return [...byProduct.values()];
  },

  checkProducts: async (lines, t) => {
    for (const line of lines) {
      const product = await Products.findByPk(line.productId, {
        transaction: t,
      });
      if (!product)
        throw new AppError(404, `product ${line.productId} not found`);
    }
  },

  writeLines: async (orderId, lines, t) => {
    for (const line of lines) {
      await PurchaseOrderItem.create(
        {
          purchaseOrderId: orderId,
          productId: line.productId,
          quantityOrdered: line.quantity,
          quantityReceived: 0,
          unitCost: line.unitCost,
        },
        { transaction: t },
      );
    }
  },

  createPurchaseOrder: async (userId, value) => {
    const supplier = await Supplier.findByPk(value.supplierId);
    if (!supplier) throw new AppError(404, "supplier not found");
    if (!supplier.active)
      throw new AppError(409, "this supplier is not active");

    const lines = mergeLines(value.items);

    const id = await sequelize.transaction(async (t) => {
      await checkProducts(lines, t);
      const order = await PurchaseOrder.create(
        {
          supplierId: supplier.id,
          status: "draft",
          totalCost: totalOf(lines),
          expectedAt: value.expectedAt || null,
          notes: value.notes || null,
          createdBy: userId,
        },
        { transaction: t },
      );
      // PO-000001
      await order.update(
        { number: "PO-" + String(order.id).padStart(6, "0") },
        { transaction: t },
      );
      await writeLines(order.id, lines, t);
      return order.id;
    });

    return findFull(id);
  },

  // Lock the purchase order so that two requests cannot change it together.
  lockOrder: async (id, t) => {
    const order = await PurchaseOrder.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) throw new AppError(404, "purchase order not found");
    return order;
  },

  updatePurchaseOrder: async (id, value) => {
    await sequelize.transaction(async (t) => {
      const order = await lockOrder(id, t);
      if (order.status !== "draft")
        throw new AppError(409, "only a draft purchase order can be changed");

      const changes = {};
      if (value.expectedAt !== undefined) changes.expectedAt = value.expectedAt;
      if (value.notes !== undefined) changes.notes = value.notes || null;

      if (value.items) {
        const lines = mergeLines(value.items);
        await checkProducts(lines, t);
        await PurchaseOrderItem.destroy({
          where: { purchaseOrderId: order.id },
          transaction: t,
        });
        await writeLines(order.id, lines, t);
        changes.totalCost = totalOf(lines);
      }
      await order.update(changes, { transaction: t });
    });

    return findFull(id);
  },

  // draft -> ordered
  placePurchaseOrder: async (id) => {
    await sequelize.transaction(async (t) => {
      const order = await lockOrder(id, t);
      if (order.status !== "draft")
        throw new AppError(
          409,
          `a ${order.status} purchase order cannot be placed`,
        );

      const supplier = await Supplier.findByPk(order.supplierId, {
        transaction: t,
      });
      if (!supplier.active)
        throw new AppError(409, "this supplier is not active");

      await order.update(
        { status: "ordered", orderedAt: new Date() },
        { transaction: t },
      );
    });

    return findFull(id);
  },

  // The delivery arrived: put the quantities in the stock.
  // value.items: [{ itemId, quantity }]. Can be called many times (partial deliveries).
  receivePurchaseOrder: async (id, value, userId) => {
    // the same line twice in the list counts as one
    const arrived = new Map();
    for (const line of value.items)
      arrived.set(line.itemId, (arrived.get(line.itemId) || 0) + line.quantity);

    await sequelize.transaction(async (t) => {
      const order = await lockOrder(id, t);
      if (order.status !== "ordered" && order.status !== "partial")
        throw new AppError(
          409,
          `a ${order.status} purchase order cannot be received`,
        );

      const items = await PurchaseOrderItem.findAll({
        where: { purchaseOrderId: order.id },
        order: [["productId", "ASC"]], // same order each time: no deadlock
        transaction: t,
      });

      for (const [itemId, quantity] of arrived) {
        const item = items.find((i) => i.id === itemId);
        if (!item)
          throw new AppError(
            404,
            `line ${itemId} is not in this purchase order`,
          );

        const left = item.quantityOrdered - item.quantityReceived;
        if (quantity > left)
          throw new AppError(
            409,
            `line ${itemId}: only ${left} still expected`,
          );

        await stockService.move(t, {
          productId: item.productId,
          quantity,
          type: "purchase",
          reason: `Purchase order ${order.number}`,
          referenceType: "purchaseOrder",
          referenceId: order.id,
          userId,
        });
      }

      const complete = items.every(
        (i) => i.quantityReceived >= i.quantityOrdered,
      );
      await order.update(
        complete
          ? { status: "received", receivedAt: new Date() }
          : { status: "partial" },
        { transaction: t },
      );
    });

    return findFull(id);
  },

  // Only before anything arrived.
  cancelPurchaseOrder: async (id) => {
    await sequelize.transaction(async (t) => {
      const order = await lockOrder(id, t);
      if (order.status !== "draft" && order.status !== "ordered")
        throw new AppError(
          409,
          `a ${order.status} purchase order cannot be cancelled`,
        );
      await order.update({ status: "cancelled" }, { transaction: t });
    });

    return findFull(id);
  },

  // Products that are low in stock, with a quantity to buy to come back to twice
  // the minimum. The quantity already ordered and not yet received is counted.
  suggestions: async () => {
    const products = await Products.findAll({
      where: sequelize.where(
        sequelize.col("inventoryonhand"),
        Op.lte,
        sequelize.col("minimumurequired"),
      ),
      order: [["id", "ASC"]],
    });
    if (products.length === 0) return [];

    const waiting = await PurchaseOrderItem.findAll({
      where: { productId: products.map((p) => p.id) },
      include: [
        {
          model: PurchaseOrder,
          as: "purchaseOrder",
          attributes: [],
          where: { status: ["ordered", "partial"] },
        },
      ],
    });

    return products
      .map((product) => {
        const onTheWay = waiting
          .filter((w) => w.productId === product.id)
          .reduce(
            (sum, w) => sum + (w.quantityOrdered - w.quantityReceived),
            0,
          );
        const toBuy =
          product.minimumurequired * 2 - product.inventoryonhand - onTheWay;
        return {
          productId: product.id,
          productname: product.productname,
          inventoryonhand: product.inventoryonhand,
          minimumurequired: product.minimumurequired,
          onTheWay,
          suggestedQuantity: Math.max(toBuy, 0),
        };
      })
      .filter((s) => s.suggestedQuantity > 0);
  },
};
module.exports = purchaseOrderService;
