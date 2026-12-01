"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class InventoryMovement extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      InventoryMovement.belongsTo(models.Products, {
        foreignKey: "productId",
        as: "product",
      });
    }
  }
  InventoryMovement.init(
    {
      productId: DataTypes.INTEGER,
      type: DataTypes.STRING,
      quantity: DataTypes.INTEGER,
      quantityBefore: DataTypes.INTEGER,
      quantityAfter: DataTypes.INTEGER,
      reason: DataTypes.STRING,
      referenceType: DataTypes.STRING,
      referenceId: DataTypes.INTEGER,
      userId: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "InventoryMovement",
    },
  );
  return InventoryMovement;
};
