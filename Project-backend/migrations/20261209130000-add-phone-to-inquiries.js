// Add an optional phone number to inquiries.
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // Development sync may have created this compatibility column already.
    const table = await queryInterface.describeTable("inquiries");
    if (!table.phone) {
      await queryInterface.addColumn("inquiries", "phone", {
        type: Sequelize.STRING(32),
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    // Make rollback safe when the column was already absent.
    const table = await queryInterface.describeTable("inquiries");
    if (table.phone) await queryInterface.removeColumn("inquiries", "phone");
  },
};
