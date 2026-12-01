"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Supplier extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Supplier.hasMany(models.PurchaseOrder, {
        foreignKey: "supplierId",
        as: "purchaseOrders",
      });
    }
  }
  Supplier.init(
    {
      name: DataTypes.STRING,
      contactName: DataTypes.STRING,
      email: DataTypes.STRING,
      phone: DataTypes.STRING,
      address: DataTypes.STRING,
      notes: DataTypes.STRING,
      active: DataTypes.BOOLEAN,
    },
    {
      sequelize,
      modelName: "Supplier",
    },
  );
  return Supplier;
};

const fields = {
  name: Joi.string().min(2).max(100),
  contactName: Joi.string().max(100).allow("", null),
  email: Joi.string().email().max(100).allow("", null),
  phone: Joi.string().max(50).allow("", null),
  address: Joi.string().max(255).allow("", null),
  notes: Joi.string().max(255).allow("", null),
  active: Joi.boolean(),
};

function validateCreate(body) {
  const schema = Joi.object({ ...fields, name: fields.name.required() });
  return schema.validate(body);
}

function validateUpdate(body) {
  const schema = Joi.object(fields).min(1);
  return schema.validate(body);
}

module.exports.validateCreate = validateCreate;
module.exports.validateUpdate = validateUpdate;
