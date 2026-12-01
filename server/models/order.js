"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
const generateInvoiceNumber = require("../services/generateInvoiceNumber");

module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Order.hasMany(models.Payments, { foreignKey: "orderId", as: "payments" });
      Order.belongsTo(models.CashShift, { foreignKey: "shiftId", as: "shift" });
    }
  }
  Order.init(
    {
      orderNumber: DataTypes.STRING,
      customerId: DataTypes.INTEGER,
      sellerId: DataTypes.INTEGER,
      shiftId: DataTypes.INTEGER,
      netPrice: DataTypes.DECIMAL(10, 2),
      gstTax: DataTypes.DECIMAL(10, 2),
      qstTax: DataTypes.DECIMAL(10, 2),
      totalTax: DataTypes.DECIMAL(10, 2),
      totalPrice: DataTypes.DECIMAL(10, 2),
      orderStatus: DataTypes.BOOLEAN,
      deliveryAddress: DataTypes.STRING(255),
      paymentMethod: DataTypes.STRING,
      paymentStatus: DataTypes.STRING,
      paymentReference: DataTypes.STRING,
      paidAt: DataTypes.DATE,
      deletedAt: DataTypes.DATE,
    },
    {
      sequelize,
      timestamps: true,
      paranoid: true,
      modelName: "Order",
      hooks: {
        beforeCreate: (order) => {
          order.orderNumber = generateInvoiceNumber();
        },
      },
    },
  );
  return Order;
};

function validateOrderBody(body) {
  const schema = Joi.object({
    customerId: Joi.number().integer().min(1).allow(null),
    deliveryAddress: Joi.string().max(255).allow("", null),
    items: Joi.array()
      .min(1)
      .items(
        Joi.object({
          productId: Joi.number().integer().min(1).required(),
          quantity: Joi.number().integer().min(1).required(),
        }),
      )
      .required(),
  }).options({ stripUnknown: true }); // paymentMethod, phone, or a price sent by mistake

  return schema.validate(body);
}

function validateOrderUpdate(body) {
  const schema = Joi.object({
    customerId: Joi.number().integer().min(1).allow(null),
    deliveryAddress: Joi.string().max(255).allow("", null),
    orderStatus: Joi.boolean(),
  }).min(1);

  return schema.validate(body);
}

module.exports.validateOrderBody = validateOrderBody;
module.exports.validateOrderUpdate = validateOrderUpdate;
