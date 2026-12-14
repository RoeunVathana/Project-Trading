// Create the project-reference card table.
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('project_references', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      division: {
        allowNull: false,
        type: Sequelize.STRING(20),
        defaultValue: 'chint',
      },
      referenceCode: {
        allowNull: false,
        type: Sequelize.STRING(100),
      },
      title: {
        allowNull: false,
        type: Sequelize.STRING(255),
      },
      category: { type: Sequelize.STRING(120) },
      sector: { type: Sequelize.STRING(120) },
      country: { type: Sequelize.STRING(120) },
      region: { type: Sequelize.STRING(120) },
      location: { type: Sequelize.STRING(500) },
      stateCity: { type: Sequelize.STRING(255) },
      monthYear: { type: Sequelize.STRING(80) },
      scale: { type: Sequelize.STRING(120) },
      year: { type: Sequelize.INTEGER },
      description: { type: Sequelize.TEXT },
      image: { type: Sequelize.STRING(1000) },
      status: { type: Sequelize.STRING(80), defaultValue: 'Operational' },
      capacityKw: { type: Sequelize.DECIMAL(12, 2) },
      locationCount: { allowNull: false, type: Sequelize.INTEGER, defaultValue: 1 },
      storageKwh: { allowNull: false, type: Sequelize.DECIMAL(12, 2), defaultValue: 0 },
      specs: { type: Sequelize.TEXT },
      sourceUrl: { type: Sequelize.STRING(1000) },
      displayOrder: { allowNull: false, type: Sequelize.INTEGER, defaultValue: 0 },
      isPublished: { allowNull: false, type: Sequelize.BOOLEAN, defaultValue: true },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('project_references', ['division', 'isPublished', 'displayOrder'], {
      name: 'project_references_public_order_idx',
    });
    await queryInterface.addIndex('project_references', ['referenceCode'], {
      name: 'project_references_reference_code_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('project_references');
  },
};
