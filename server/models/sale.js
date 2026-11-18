"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Sale extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Sale.init(
    {
      productId: DataTypes.INTEGER,
      sales: DataTypes.INTEGER,
      price: DataTypes.REAL,
      orderId: DataTypes.INTEGER,
      // Money taken off the whole line (price is per item, before discount).
      discount: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
      // Items of this line already refunded (see refundController).
      refundedQuantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      deletedAt: DataTypes.DATE,
    },
    {
      sequelize,
      timestamps: true,
      paranoid: true,
      modelName: "Sale",
    }
  );
  return Sale;
};

function validateSale(sale) {
  const schema = Joi.object({
    productId: Joi.number().integer().required(),
    sales: Joi.number().integer().min(1).required(), // quantity sold
    price: Joi.number().min(0).required(), // price of one item, before discount
    discount: Joi.number().min(0).default(0), // off the whole line
    orderId: Joi.number().required(),
  }).custom((value, helpers) => {
    if (value.discount > value.price * value.sales)
      return helpers.message(
        '"discount" cannot be more than price × quantity for the line',
      );
    return value;
  });

  return schema.validate(sale);
}

module.exports.validate = validateSale;
