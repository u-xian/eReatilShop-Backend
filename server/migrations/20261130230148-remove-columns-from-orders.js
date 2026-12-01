"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeColumn("Orders", "paymentMethod");
    await queryInterface.removeColumn("Orders", "paymentStatus");
    await queryInterface.removeColumn("Orders", "paymentReference");
    await queryInterface.removeColumn("Orders", "paidAt");
  },

  async down(queryInterface, Sequelize) {},
};
