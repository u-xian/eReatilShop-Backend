"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Payments extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Payments.belongsTo(models.Order, { foreignKey: "orderId", as: "order" });
    }
  }
  Payments.init(
    {
      orderId: DataTypes.INTEGER,
      paymentMethod: DataTypes.STRING,
      provider: DataTypes.STRING,
      referenceNumber: DataTypes.STRING,
      amount: DataTypes.DECIMAL(10, 2),
      currency: DataTypes.STRING(3),
      status: DataTypes.STRING,
      paidAt: DataTypes.DATE,
    },
    {
      sequelize,
      modelName: "Payments",
    },
  );
  return Payments;
};

// How the client wants to pay. Used by POST /checkout and POST /payments/charge
const choice = {
  method: Joi.string().valid("card", "momo", "cash").default("card"),
  // the phone number is needed for MoMo only: digits, with the country code
  phone: Joi.string()
    .pattern(/^[0-9]{9,15}$/)
    .when("method", { is: "momo", then: Joi.required() }),
};

function validateChoice(body) {
  return Joi.object(choice).validate(body);
}

// Body of POST /payments/charge
function validateCharge(body) {
  const schema = Joi.object({
    orderId: Joi.number().integer().min(1).required(),
    ...choice,
  });
  return schema.validate(body);
}

module.exports.validateChoice = validateChoice;
module.exports.validateCharge = validateCharge;
