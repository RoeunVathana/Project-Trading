// Create the project-detail records used by all province pages.
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  // Create the table and indexes required by public province queries.
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('distribution_partners', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      partner_code: {
        allowNull: false,
        type: Sequelize.STRING(40),
      },
      province_slug: {
        allowNull: false,
        type: Sequelize.STRING(120),
      },
      province_name: {
        allowNull: false,
        type: Sequelize.STRING(160),
      },
      name: {
        allowNull: false,
        type: Sequelize.STRING(255),
      },
      project_type: {
        allowNull: false,
        type: Sequelize.STRING(180),
      },
      project_focus: {
        type: Sequelize.TEXT,
      },
      status: {
        allowNull: false,
        type: Sequelize.STRING(30),
        defaultValue: 'active',
      },
      status_label: {
        type: Sequelize.STRING(100),
      },
      representative: {
        allowNull: false,
        type: Sequelize.STRING(160),
      },
      representative_code: {
        type: Sequelize.STRING(80),
      },
      address: {
        allowNull: false,
        type: Sequelize.STRING(500),
      },
      date_installed: {
        type: Sequelize.DATE,
      },
      latitude: {
        type: Sequelize.DECIMAL(10, 7),
      },
      longitude: {
        type: Sequelize.DECIMAL(10, 7),
      },
      map_url: {
        type: Sequelize.STRING(1000),
      },
      main_image: {
        type: Sequelize.STRING(1000),
      },
      gallery_images: {
        allowNull: false,
        type: Sequelize.JSON,
        defaultValue: [],
      },
      description: {
        type: Sequelize.TEXT,
      },
      is_published: {
        allowNull: false,
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      display_order: {
        allowNull: false,
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    // Enforce one partner number per province while allowing the same number elsewhere.
    await queryInterface.addIndex('distribution_partners', ['province_slug', 'partner_code'], {
      unique: true,
      name: 'distribution_partners_province_code_unique_idx',
    });
    // Keep public province/status pagination queries fast.
    await queryInterface.addIndex('distribution_partners', ['province_slug', 'status', 'is_published', 'display_order'], {
      name: 'distribution_partners_public_filter_idx',
    });
  },

  // Remove the table and its indexes when the migration is rolled back.
  async down(queryInterface) {
    await queryInterface.dropTable('distribution_partners');
  },
};
