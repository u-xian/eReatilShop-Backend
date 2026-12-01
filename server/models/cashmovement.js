"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class CashMovement extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      CashMovement.belongsTo(models.CashShift, {
        foreignKey: "shiftId",
        as: "shift",
      });
    }
  }
  CashMovement.init(
    {
      shiftId: DataTypes.INTEGER,
      type: DataTypes.STRING,
      amount: DataTypes.DECIMAL(10, 2),
      reason: DataTypes.STRING,
      createdBy: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "CashMovement",
    },
  );
  return CashMovement;
};
