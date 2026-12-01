"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class StockCount extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      StockCount.hasMany(models.StockCountItem, {
        foreignKey: "stockCountId",
        as: "items",
      });
    }
  }
  StockCount.init(
    {
      number: DataTypes.STRING,
      status: DataTypes.STRING,
      categoryId: DataTypes.INTEGER,
      notes: DataTypes.STRING,
      createdBy: DataTypes.INTEGER,
      approvedBy: DataTypes.INTEGER,
      approvedAt: DataTypes.DATE,
    },
    {
      sequelize,
      modelName: "StockCount",
    },
  );
  return StockCount;
};

function validateOpen(body) {
  const schema = Joi.object({
    categoryId: Joi.number().integer().min(1).allow(null),
    notes: Joi.string().max(255).allow("", null),
  });
  return schema.validate(body);
}

function validateCounted(body) {
  const schema = Joi.object({
    items: Joi.array()
      .items(
        Joi.object({
          productId: Joi.number().integer().min(1).required(),
          countedQuantity: Joi.number()
            .integer()
            .min(0)
            .max(1000000)
            .required(),
        }),
      )
      .min(1)
      .max(1000)
      .required(),
  });
  return schema.validate(body);
}

function validateApprove(body) {
  const schema = Joi.object({
    ignoreUncounted: Joi.boolean().default(false),
  });
  return schema.validate(body);
}

module.exports.validateOpen = validateOpen;
module.exports.validateCounted = validateCounted;
module.exports.validateApprove = validateApprove;
