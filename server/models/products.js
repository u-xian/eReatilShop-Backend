"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Products extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Products.init(
    {
      productname: DataTypes.STRING,
      productnumber: DataTypes.STRING,
      imageUrl: DataTypes.STRING,
      startinginventory: DataTypes.INTEGER,
      inventoryshipped: DataTypes.INTEGER,
      inventoryonhand: DataTypes.INTEGER,
      minimumurequired: DataTypes.INTEGER,
      buyingPrice: DataTypes.FLOAT,
      sellingPrice: DataTypes.FLOAT,
      taxable: DataTypes.BOOLEAN,
      categoryId: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "Products",
    },
  );
  return Products;
};

function validateProduct(product) {
  const schema = Joi.object({
    productname: Joi.string().min(2).max(50).required(),
    productnumber: Joi.string().min(2).max(50).required(),
    imageUrl: Joi.string().uri().required(),
    startinginventory: Joi.number().integer().required(),
    minimumurequired: Joi.number().integer().required(),
    buyingPrice: Joi.number().min(0).required(),
    sellingPrice: Joi.number().min(0).required(),
    categoryId: Joi.number().integer().required(),
  });

  return schema.validate(product);
}

module.exports.validate = validateProduct;
