"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("StockCounts", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      number: {
        type: Sequelize.STRING(20),
        unique: true,
      },
      status: {
        allowNull: false,
        type: Sequelize.STRING(10),
        defaultValue: "open",
      },
      categoryId: {
        type: Sequelize.INTEGER,
      },
      notes: {
        type: Sequelize.STRING(255),
      },
      createdBy: {
        type: Sequelize.INTEGER,
      },
      approvedBy: {
        type: Sequelize.INTEGER,
      },
      approvedAt: {
        type: Sequelize.DATE,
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
    await queryInterface.addIndex("StockCounts", ["status"], {
      unique: true,
      where: { status: "open" },
      name: "stock_counts_one_open",
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("StockCounts");
  },
};
