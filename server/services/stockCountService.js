const {
  sequelize,
  Products,
  StockCount,
  StockCountItem,
  Category,
} = require("../models");
const stockService = require("./stockService");
const { toId } = require("./queryHelpers");
const AppError = require("../AppError");

const cents = (amount) => Math.round(Number(amount || 0) * 100);

async function findOpen(id, t) {
  const count = await StockCount.findByPk(toId(id), {
    transaction: t,
    lock: t ? t.LOCK.UPDATE : undefined,
  });
  if (!count) throw new AppError(404, "stock count not found");
  if (count.status !== "open")
    throw new AppError(409, `this stock count is ${count.status}`);
  return count;
}

async function withDetails(id) {
  const count = await StockCount.findByPk(id, {
    include: [
      {
        model: StockCountItem,
        as: "items",
        include: [
          {
            model: Products,
            as: "product",
            attributes: ["id", "productname", "productnumber", "buyingPrice"],
          },
        ],
      },
    ],
    order: [[{ model: StockCountItem, as: "items" }, "productId", "ASC"]],
  });
  if (!count) throw new AppError(404, "stock count not found");

  let counted = 0;
  let different = 0;
  let units = 0;
  let value = 0;
  const items = count.items.map((item) => {
    const entered = item.countedQuantity !== null;
    const difference = entered
      ? item.countedQuantity - item.expectedQuantity
      : null;
    if (entered) counted += 1;
    if (entered && difference !== 0) {
      different += 1;
      units += difference;
      value += difference * cents(item.product.buyingPrice);
    }
    return { ...item.toJSON(), difference };
  });

  return {
    ...count.toJSON(),
    items,
    summary: {
      products: items.length,
      counted,
      notCounted: items.length - counted,
      withDifference: different,
      differenceUnits: units,
      differenceValue: value / 100,
    },
  };
}

const stockCountService = {
  open: async (user, value) => {
    if (value.categoryId) {
      const category = await Category.findByPk(value.categoryId);
      if (!category) throw new AppError(404, "category not found");
    }
    const where = value.categoryId ? { categoryId: value.categoryId } : {};

    const id = await sequelize
      .transaction(async (t) => {
        const products = await Products.findAll({
          where,
          order: [["id", "ASC"]],
          transaction: t,
        });
        if (products.length === 0)
          throw new AppError(409, "There is no product to count");

        const count = await StockCount.create(
          {
            status: "open",
            categoryId: value.categoryId || null,
            notes: value.notes || null,
            createdBy: user.userid,
          },
          { transaction: t },
        );
        await count.update(
          { number: "SC-" + String(count.id).padStart(6, "0") },
          { transaction: t },
        );
        for (const product of products) {
          await StockCountItem.create(
            {
              stockCountId: count.id,
              productId: product.id,
              expectedQuantity: product.inventoryonhand,
            },
            { transaction: t },
          );
        }
        return count.id;
      })
      .catch((err) => {
        if (err.name === "SequelizeUniqueConstraintError")
          throw new AppError(409, "A stock count is already open");
        throw err;
      });

    return withDetails(id);
  },

  list: async () => {
    return StockCount.findAll({ order: [["id", "DESC"]], limit: 100 });
  },

  get: async (id) => withDetails(toId(id)),

  enterCounts: async (id, value) => {
    await sequelize.transaction(async (t) => {
      const count = await findOpen(id, t);
      const items = await StockCountItem.findAll({
        where: { stockCountId: count.id },
        transaction: t,
      });
      for (const line of value.items) {
        const item = items.find((i) => i.productId === line.productId);
        if (!item)
          throw new AppError(
            404,
            `product ${line.productId} is not in this stock count`,
          );
        await item.update(
          { countedQuantity: line.countedQuantity },
          { transaction: t },
        );
      }
    });
    return withDetails(toId(id));
  },

  approve: async (user, id, value) => {
    await sequelize.transaction(async (t) => {
      const count = await findOpen(id, t);
      const items = await StockCountItem.findAll({
        where: { stockCountId: count.id },
        order: [["productId", "ASC"]],
        transaction: t,
      });

      const notCounted = items.filter((i) => i.countedQuantity === null).length;
      if (notCounted > 0 && !value.ignoreUncounted)
        throw new AppError(
          409,
          `${notCounted} product(s) are not counted yet. Count them, or send ignoreUncounted: true`,
        );

      for (const item of items) {
        if (item.countedQuantity === null) continue;
        const difference = item.countedQuantity - item.expectedQuantity;
        if (difference === 0) continue;
        await stockService.move(t, {
          productId: item.productId,
          quantity: difference,
          type: "count",
          reason: `Stock count ${count.number}`,
          referenceType: "stockCount",
          referenceId: count.id,
          userId: user.userid,
        });
      }

      await count.update(
        { status: "approved", approvedBy: user.userid, approvedAt: new Date() },
        { transaction: t },
      );
    });
    return withDetails(toId(id));
  },

  cancel: async (id) => {
    await sequelize.transaction(async (t) => {
      const count = await findOpen(id, t);
      await count.update({ status: "cancelled" }, { transaction: t });
    });
    return withDetails(toId(id));
  },
};

module.exports = stockCountService;
