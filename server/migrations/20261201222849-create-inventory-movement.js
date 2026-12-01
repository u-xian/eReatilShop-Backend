"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("InventoryMovements", {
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
      type: {
        allowNull: false,
        type: Sequelize.STRING(20),
      },
      quantity: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      quantityBefore: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      quantityAfter: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      reason: {
        type: Sequelize.STRING(255),
      },
      referenceType: {
        type: Sequelize.STRING(30),
      },
      referenceId: {
        type: Sequelize.INTEGER,
      },
      userId: {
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
    await queryInterface.addIndex("InventoryMovements", [
      "productId",
      "createdAt",
    ]);
    await queryInterface.addIndex("InventoryMovements", ["type"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("InventoryMovements");
  },
};
