// Import Sequelize's base model class.
const { Model } = require("sequelize");

// Export the machine specification model factory.
module.exports = (sequelize, DataTypes) => {
  class MachineSpec extends Model {
    // Link a specification row back to its machine.
    static associate(models) {
      MachineSpec.belongsTo(models.Machine, {
        foreignKey: "machineId",
        as: "machine",
      });
    }
  }

  // Define both legacy and structured specification columns.
  MachineSpec.init(
    {
      // Store the owning machine ID.
      machineId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      // Group related specification rows under a section.
      section: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },

      // Store the label shown beside the value.
      label: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },

      // Store the display value for the specification.
      value: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      // Control row order inside a section.
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },

      // Structured specification name.
      specName: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      // Structured specification value.
      specValue: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      frameVariation: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      ratedCurrent: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      voltage: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      icuIcs: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      poles: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      mounting: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      tripUnit: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "MachineSpec",
      tableName: "machine_specs",
    },
  );

  return MachineSpec;
};
