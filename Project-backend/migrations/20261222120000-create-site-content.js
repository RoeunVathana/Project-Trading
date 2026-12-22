'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('site_contents', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      scope: { type: Sequelize.STRING(500), allowNull: false },
      contentKey: { type: Sequelize.STRING(1000), allowNull: false },
      language: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'all' },
      kind: { type: Sequelize.STRING(24), allowNull: false },
      value: { type: Sequelize.TEXT, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('site_contents', ['scope', 'contentKey', 'language'], { unique: true, name: 'site_contents_unique' });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('site_contents');
  },
};
