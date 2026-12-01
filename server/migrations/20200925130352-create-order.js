"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("Orders", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      orderNumber: {
        type: Sequelize.STRING,
      },
      customerId: {
        type: Sequelize.INTEGER,
      },
      sellerId: {
        type: Sequelize.INTEGER,
      },
      netPrice: {
        type: Sequelize.DECIMAL(10, 2),
      },
      gstTax: {
        type: Sequelize.DECIMAL(10, 2),
      },
      qstTax: {
        type: Sequelize.DECIMAL(10, 2),
      },
      totalTax: {
        type: Sequelize.DECIMAL(10, 2),
      },
      totalPrice: {
        type: Sequelize.DECIMAL(10, 2),
      },
      orderStatus: {
        type: Sequelize.BOOLEAN,
      },
      deliveryAddress: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      paymentMethod: {
        type: Sequelize.STRING,
      },
      paymentStatus: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "unpaid", // unpaid, pending, paid, failed
      },
      paymentReference: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      paidAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      deletedAt: {
        allowNull: true,
        type: Sequelize.DATE,
      },
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("Orders");
  },
};
