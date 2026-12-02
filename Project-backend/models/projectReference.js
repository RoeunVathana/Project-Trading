const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ProjectReference extends Model {}

  ProjectReference.init(
    {
      division: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "chint",
      },
      referenceCode: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      category: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      sector: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      country: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      region: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      location: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      stateCity: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      monthYear: {
        type: DataTypes.STRING(80),
        allowNull: true,
      },
      scale: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      year: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      image: {
        type: DataTypes.STRING(1000),
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(80),
        allowNull: true,
        defaultValue: "Operational",
      },
      capacityKw: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
      },
      locationCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      storageKwh: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      specs: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      sourceUrl: {
        type: DataTypes.STRING(1000),
        allowNull: true,
      },
      displayOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      isPublished: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: "ProjectReference",
      tableName: "project_references",
    },
  );

  return ProjectReference;
};
