// Create the inquiry table used by contact forms.
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("inquiries", {
      id: { allowNull: false, autoIncrement: true, primaryKey: true, type: Sequelize.INTEGER },
      inquiryType: { allowNull: false, type: Sequelize.STRING(32) },
      name: { allowNull: false, type: Sequelize.STRING(120) },
      email: { allowNull: false, type: Sequelize.STRING(254) },
      machineSeries: { allowNull: true, type: Sequelize.STRING(160) },
      organization: { allowNull: true, type: Sequelize.STRING(160) },
      description: { allowNull: false, type: Sequelize.TEXT },
      status: { allowNull: false, type: Sequelize.STRING(24), defaultValue: "new" },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("inquiries");
  },
};
