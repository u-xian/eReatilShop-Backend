"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("StockAdjustments", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      productId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Products", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      quantity: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      reasonCode: {
        allowNull: false,
        type: Sequelize.STRING(20),
      },
      note: {
        type: Sequelize.STRING(255),
      },
      value: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      status: {
        allowNull: false,
        type: Sequelize.STRING(10),
        defaultValue: "pending",
      },
      requestedBy: {
        type: Sequelize.INTEGER,
      },
      decidedBy: {
        type: Sequelize.INTEGER,
      },
      decidedAt: {
        type: Sequelize.DATE,
      },
      decisionNote: {
        type: Sequelize.STRING(255),
      },
      movementId: {
        type: Sequelize.INTEGER,
        references: { model: "InventoryMovements", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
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
    await queryInterface.addIndex("StockAdjustments", ["status"]);
    await queryInterface.addIndex("StockAdjustments", ["productId"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("StockAdjustments");
  },
};
