const { Op, fn, col } = require("sequelize");
const {
  sequelize,
  Products,
  Category,
  InventoryMovement,
} = require("../models");
const stockService = require("./stockService");
const { getPage, getDateRange, toId } = require("./queryHelpers");
const AppError = require("../AppError");

const cents = (amount) => Math.round(Number(amount || 0) * 100);

async function categoryNames() {
  const categories = await Category.findAll();
  return new Map(categories.map((c) => [c.id, c.name]));
}

const inventoryReportService = {
  movements: async (query) => {
    const where = {};
    if (query.productId) where.productId = toId(query.productId, "productId");
    if (query.type) {
      if (!stockService.TYPES.includes(query.type))
        throw new AppError(
          400,
          `type must be one of: ${stockService.TYPES.join(", ")}`,
        );
      where.type = query.type;
    }
    const range = getDateRange(query);
    if (range[Op.gte] || range[Op.lt]) where.createdAt = range;

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await InventoryMovement.findAndCountAll({
      where,
      include: [
        {
          model: Products,
          as: "product",
          attributes: ["id", "productname", "productnumber"],
        },
      ],
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    return { data: rows, page, pageSize, total: count };
  },

  summary: async (query) => {
    const where = {};
    const range = getDateRange(query);
    if (range[Op.gte] || range[Op.lt]) where.createdAt = range;

    const rows = await InventoryMovement.findAll({
      where,
      attributes: [
        "type",
        [fn("COUNT", col("id")), "movements"],
        [fn("SUM", col("quantity")), "units"],
      ],
      group: ["type"],
      raw: true,
    });
    const byType = {};
    for (const type of stockService.TYPES)
      byType[type] = { movements: 0, units: 0 };
    for (const row of rows)
      byType[row.type] = {
        movements: Number(row.movements),
        units: Number(row.units),
      };
    return byType;
  },

  valuation: async (query) => {
    const where = {};
    if (query.categoryId)
      where.categoryId = toId(query.categoryId, "categoryId");
    const [products, names] = await Promise.all([
      Products.findAll({ where, order: [["id", "ASC"]] }),
      categoryNames(),
    ]);

    const byCategory = new Map();
    const total = { units: 0, cost: 0, retail: 0 };
    const rows = products.map((p) => {
      const cost = p.inventoryonhand * cents(p.buyingPrice);
      const retail = p.inventoryonhand * cents(p.sellingPrice);

      const group = byCategory.get(p.categoryId) || {
        units: 0,
        cost: 0,
        retail: 0,
      };
      group.units += p.inventoryonhand;
      group.cost += cost;
      group.retail += retail;
      byCategory.set(p.categoryId, group);

      total.units += p.inventoryonhand;
      total.cost += cost;
      total.retail += retail;
      return {
        productId: p.id,
        productname: p.productname,
        categoryId: p.categoryId,
        inventoryonhand: p.inventoryonhand,
        buyingPrice: p.buyingPrice,
        sellingPrice: p.sellingPrice,
        costValue: cost / 100,
        retailValue: retail / 100,
      };
    });

    const money = (g) => ({
      units: g.units,
      costValue: g.cost / 100,
      retailValue: g.retail / 100,
      potentialProfit: (g.retail - g.cost) / 100,
    });
    return {
      products: rows,
      categories: [...byCategory.entries()].map(([categoryId, g]) => ({
        categoryId,
        name: names.get(categoryId) || null,
        ...money(g),
      })),
      total: money(total),
    };
  },

  lowStock: async () => {
    const [products, names] = await Promise.all([
      Products.findAll({
        where: sequelize.where(
          col("inventoryonhand"),
          Op.lte,
          col("minimumurequired"),
        ),
      }),
      categoryNames(),
    ]);
    return products
      .map((p) => ({
        productId: p.id,
        productname: p.productname,
        category: names.get(p.categoryId) || null,
        inventoryonhand: p.inventoryonhand,
        minimumurequired: p.minimumurequired,
        missing: p.minimumurequired - p.inventoryonhand,
      }))
      .sort((a, b) => b.missing - a.missing);
  },
};

module.exports = inventoryReportService;
