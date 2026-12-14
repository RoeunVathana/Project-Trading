// Create the Telegram support contact table.
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("telegram_supports", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      label: {
        allowNull: false,
        type: Sequelize.STRING(100),
        defaultValue: "Support",
      },
      url: {
        allowNull: false,
        type: Sequelize.STRING(500),
      },
      isActive: {
        allowNull: false,
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      displayOrder: {
        allowNull: false,
        type: Sequelize.INTEGER,
        defaultValue: 0,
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
  },

  async down(queryInterface) {
    await queryInterface.dropTable("telegram_supports");
  },
};
