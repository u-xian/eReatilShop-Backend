"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class PurchaseOrder extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      PurchaseOrder.belongsTo(models.Supplier, {
        foreignKey: "supplierId",
        as: "supplier",
      });
      PurchaseOrder.hasMany(models.PurchaseOrderItem, {
        foreignKey: "purchaseOrderId",
        as: "items",
      });
    }
  }
  PurchaseOrder.init(
    {
      number: DataTypes.STRING,
      supplierId: DataTypes.INTEGER,
      status: DataTypes.STRING,
      totalCost: DataTypes.DECIMAL,
      expectedAt: DataTypes.DATE,
      orderedAt: DataTypes.DATE,
      receivedAt: DataTypes.DATE,
      notes: DataTypes.STRING,
      createdBy: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "PurchaseOrder",
    },
  );
  return PurchaseOrder;
};

const item = Joi.object({
  productId: Joi.number().integer().min(1).required(),
  quantity: Joi.number().integer().min(1).max(100000).required(),
  unitCost: Joi.number().min(0).max(99999999).precision(2).required(),
});

const items = Joi.array().items(item).min(1).max(200);

function validateCreate(body) {
  const schema = Joi.object({
    supplierId: Joi.number().integer().min(1).required(),
    expectedAt: Joi.date().iso().allow(null),
    notes: Joi.string().max(255).allow("", null),
    items: items.required(),
  });
  return schema.validate(body);
}

function validateUpdate(body) {
  const schema = Joi.object({
    expectedAt: Joi.date().iso().allow(null),
    notes: Joi.string().max(255).allow("", null),
    items,
  }).min(1);
  return schema.validate(body);
}

function validateReceive(body) {
  const schema = Joi.object({
    items: Joi.array()
      .items(
        Joi.object({
          itemId: Joi.number().integer().min(1).required(),
          quantity: Joi.number().integer().min(1).required(),
        }),
      )
      .min(1)
      .required(),
  });
  return schema.validate(body);
}

module.exports.validateCreate = validateCreate;
module.exports.validateUpdate = validateUpdate;
module.exports.validateReceive = validateReceive;
