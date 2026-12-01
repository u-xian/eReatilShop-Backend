"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("CashShifts", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "open", // open, closed
      },
      openingAmount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      openedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      closedAt: {
        type: Sequelize.DATE,
      },
      expectedAmount: {
        type: Sequelize.DECIMAL(10, 2),
      },
      countedAmount: {
        type: Sequelize.DECIMAL(10, 2),
      },
      difference: {
        type: Sequelize.DECIMAL(10, 2),
      },
      closedBy: {
        type: Sequelize.INTEGER,
      },
      notes: {
        type: Sequelize.STRING,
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

    await queryInterface.addIndex("CashShifts", ["userId"], {
      unique: true,
      where: { status: "open" },
      name: "cash_shifts_one_open_per_user",
    });

    await queryInterface.addIndex("CashShifts", ["openedAt"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("CashShifts");
  },
};
