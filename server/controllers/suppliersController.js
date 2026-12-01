const _ = require("lodash");
const { Supplier, PurchaseOrder } = require("../models");
const { validateCreate, validateUpdate } = require("../models/supplier");
const AppError = require("../AppError");

const FIELDS = [
  "name",
  "contactName",
  "email",
  "phone",
  "address",
  "notes",
  "active",
];

async function findSupplier(id) {
  const supplier = await Supplier.findByPk(id);
  if (!supplier) throw new AppError(404, "supplier not found");
  return supplier;
}

const suppliersController = {
  create: async (req, res) => {
    const { error, value } = validateCreate(req.body);
    if (error) throw new AppError(400, error.details[0].message);

    const supplier = await Supplier.create({
      active: true,
      ..._.pick(value, FIELDS),
    });
    res.status(201).json({ data: supplier });
  },
  list: async (req, res) => {
    const where = {};
    if (req.query.active === "true") where.active = true;
    if (req.query.active === "false") where.active = false;
    const suppliers = await Supplier.findAll({
      where,
      order: [["name", "ASC"]],
    });
    res.status(200).json({ data: suppliers });
  },

  listById: async (req, res) => {
    const supplier = await findSupplier(req.params.supplierId);
    res.status(200).json({ data: supplier });
  },

  update: async (req, res) => {
    const { error, value } = validateUpdate(req.body);
    if (error) throw new AppError(400, error.details[0].message);

    const supplier = await findSupplier(req.params.supplierId);
    await supplier.update(_.pick(value, FIELDS));
    res.status(200).json({ data: supplier });
  },

  delete: async (req, res) => {
    const supplier = await findSupplier(req.params.supplierId);
    const count = await PurchaseOrder.count({
      where: { supplierId: supplier.id },
    });
    if (count > 0)
      throw new AppError(
        409,
        "this supplier has purchase orders, deactivate it instead",
      );
    await supplier.destroy();
    res.status(204).send();
  },
};

module.exports = suppliersController;
