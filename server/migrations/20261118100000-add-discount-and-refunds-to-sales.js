"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Money taken off the whole sale line (not per item). 0 = no discount.
    await queryInterface.addColumn("Sales", "discount", {
      type: Sequelize.DOUBLE,
      allowNull: false,
      defaultValue: 0,
    });
    // How many items of this line have been refunded so far.
    await queryInterface.addColumn("Sales", "refundedQuantity", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("Sales", "refundedQuantity");
    await queryInterface.removeColumn("Sales", "discount");
  },
};
