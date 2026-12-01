"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class StockAdjustment extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      StockAdjustment.belongsTo(models.Products, {
        foreignKey: "productId",
        as: "product",
      });
    }
  }
  StockAdjustment.init(
    {
      productId: DataTypes.INTEGER,
      quantity: DataTypes.INTEGER,
      reasonCode: DataTypes.STRING,
      note: DataTypes.STRING,
      value: DataTypes.DECIMAL(10, 2),
      status: DataTypes.STRING,
      requestedBy: DataTypes.INTEGER,
      decidedBy: DataTypes.INTEGER,
      decidedAt: DataTypes.DATE,
      decisionNote: DataTypes.STRING,
      movementId: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "StockAdjustment",
    },
  );
  return StockAdjustment;
};

const REASONS = ["damaged", "lost", "expired", "found", "correction", "other"];

function validateAdjustment(body) {
  const schema = Joi.object({
    productId: Joi.number().integer().min(1).required(),
    // negative takes stock out, positive puts stock in
    quantity: Joi.number()
      .integer()
      .min(-100000)
      .max(100000)
      .invalid(0)
      .required(),
    reasonCode: Joi.string()
      .valid(...REASONS)
      .required(),
    note: Joi.string().max(255).allow("", null),
  });
  return schema.validate(body);
}

function validateDecision(body) {
  const schema = Joi.object({
    note: Joi.string().max(255).allow("", null),
  });
  return schema.validate(body);
}

module.exports.REASONS = REASONS;
module.exports.validateAdjustment = validateAdjustment;
module.exports.validateDecision = validateDecision;
