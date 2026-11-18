"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Refunds", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      saleId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Sales", key: "id" },
        onDelete: "RESTRICT",
      },
      orderId: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      productId: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      quantity: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      // Money given back to the customer for this refund.
      amount: {
        allowNull: false,
        type: Sequelize.DOUBLE,
      },
      reason: {
        type: Sequelize.STRING,
      },
      // Id of the user who made the refund.
      refundedBy: {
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
    await queryInterface.addIndex("Refunds", ["saleId"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("Refunds");
  },
};
