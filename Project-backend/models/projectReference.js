// Import Sequelize's base model class.
const { Model } = require("sequelize");

// Export the project-reference model factory.
module.exports = (sequelize, DataTypes) => {
  // Store one completed project card shown in the references pages.
  class ProjectReference extends Model {}

  // Define project identity, location, capacity, and publication fields.
  ProjectReference.init(
    {
      // Identify which catalog division owns the reference.
      division: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "chint",
      },
      // Store the internal or customer-facing reference code.
      referenceCode: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      // Store the project title.
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      // Store optional classification and location details.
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
      // Store the project year when known.
      year: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      // Store the longer project description.
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // Store the public project image URL.
      image: {
        type: DataTypes.STRING(1000),
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(80),
        allowNull: true,
        defaultValue: "Operational",
      },
      // Store numeric capacity and location metrics.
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
      // Control whether the reference is visible publicly.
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

  // Return the initialized model.
  return ProjectReference;
};
