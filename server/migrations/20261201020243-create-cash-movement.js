"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("CashMovements", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      shiftId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "CashShifts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      type: {
        allowNull: false,
        type: Sequelize.STRING(3),
      },
      amount: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      reason: {
        allowNull: false,
        type: Sequelize.STRING(255),
      },
      createdBy: {
        type: Sequelize.INTEGER,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });
    await queryInterface.addIndex("CashMovements", ["shiftId"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("CashMovements");
  },
};
