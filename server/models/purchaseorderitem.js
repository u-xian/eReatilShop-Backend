"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class PurchaseOrderItem extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      PurchaseOrderItem.belongsTo(models.PurchaseOrder, {
        foreignKey: "purchaseOrderId",
        as: "purchaseOrder",
      });
      PurchaseOrderItem.belongsTo(models.Products, {
        foreignKey: "productId",
        as: "product",
      });
    }
  }
  PurchaseOrderItem.init(
    {
      purchaseOrderId: DataTypes.INTEGER,
      productId: DataTypes.INTEGER,
      quantityOrdered: DataTypes.INTEGER,
      quantityReceived: DataTypes.INTEGER,
      unitCost: DataTypes.DECIMAL,
    },
    {
      sequelize,
      modelName: "PurchaseOrderItem",
    },
  );
  return PurchaseOrderItem;
};
