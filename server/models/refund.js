"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Refund extends Model {
    static associate(models) {
      // define association here
    }
  }
  Refund.init(
    {
      saleId: DataTypes.INTEGER,
      orderId: DataTypes.INTEGER,
      productId: DataTypes.INTEGER,
      quantity: DataTypes.INTEGER,
      amount: DataTypes.DOUBLE, // money given back for this refund
      reason: DataTypes.STRING,
      refundedBy: DataTypes.INTEGER, // user id
    },
    {
      sequelize,
      modelName: "Refund",
    },
  );
  return Refund;
};

// Body of POST /sale/:saleId/refund
function validateRefund(refund) {
  const schema = Joi.object({
    quantity: Joi.number().integer().min(1).required(),
    reason: Joi.string().max(255).allow(""),
  });

  return schema.validate(refund);
}

module.exports.validate = validateRefund;
