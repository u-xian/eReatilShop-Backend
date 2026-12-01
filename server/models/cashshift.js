"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class CashShift extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      CashShift.belongsTo(models.Users, {
        foreignKey: "userId",
        as: "cashier",
      });
      CashShift.hasMany(models.CashMovement, {
        foreignKey: "shiftId",
        as: "movements",
      });
      CashShift.hasMany(models.Order, { foreignKey: "shiftId", as: "orders" });
    }
  }
  CashShift.init(
    {
      userId: DataTypes.INTEGER,
      status: DataTypes.STRING,
      openingAmount: DataTypes.DECIMAL(10, 2),
      openedAt: DataTypes.DATE,
      closedAt: DataTypes.DATE,
      expectedAmount: DataTypes.DECIMAL(10, 2),
      countedAmount: DataTypes.DECIMAL(10, 2),
      difference: DataTypes.DECIMAL(10, 2),
      closedBy: DataTypes.INTEGER,
      notes: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: "CashShift",
    },
  );
  return CashShift;
};

const money = Joi.number().min(0).max(1000000).precision(2);

function validateOpen(body) {
  const schema = Joi.object({
    openingAmount: money.required(),
    notes: Joi.string().max(255).allow("", null),
  });
  return schema.validate(body);
}

function validateClose(body) {
  const schema = Joi.object({
    countedAmount: money.required(),
    notes: Joi.string().max(255).allow("", null),
  });
  return schema.validate(body);
}

function validateMovement(body) {
  const schema = Joi.object({
    type: Joi.string().valid("in", "out").required(),
    amount: money.min(0.01).required(),
    reason: Joi.string().min(2).max(255).required(),
  });
  return schema.validate(body);
}

module.exports.validateOpen = validateOpen;
module.exports.validateClose = validateClose;
module.exports.validateMovement = validateMovement;
