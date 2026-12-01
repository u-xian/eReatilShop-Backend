"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("StockCountItems", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      stockCountId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "StockCounts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      productId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Products", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      expectedQuantity: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      countedQuantity: {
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
    await queryInterface.addIndex(
      "StockCountItems",
      ["stockCountId", "productId"],
      {
        unique: true,
        name: "stock_count_items_unique",
      },
    );
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("StockCountItems");
  },
};
