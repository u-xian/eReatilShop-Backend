"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class StockCountItem extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      StockCountItem.belongsTo(models.StockCount, {
        foreignKey: "stockCountId",
        as: "stockCount",
      });
      StockCountItem.belongsTo(models.Products, {
        foreignKey: "productId",
        as: "product",
      });
    }
  }
  StockCountItem.init(
    {
      stockCountId: DataTypes.INTEGER,
      productId: DataTypes.INTEGER,
      expectedQuantity: DataTypes.INTEGER,
      countedQuantity: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "StockCountItem",
    },
  );
  return StockCountItem;
};
