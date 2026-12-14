// Import Sequelize's base model class.
const { Model } = require("sequelize");

// Export the machine model factory.
module.exports = (sequelize, DataTypes) => {
  class Machine extends Model {
    // Connect a machine to its category and child media/specification records.
    static associate(models) {
      Machine.belongsTo(models.Category, {
        foreignKey: "categoryId",
        as: "category",
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      });

      Machine.hasMany(models.MachineGallery, {
        foreignKey: "machineId",
        as: "gallery",
        onDelete: "CASCADE",
      });

      Machine.hasMany(models.MachineSpec, {
        foreignKey: "machineId",
        as: "specs",
        onDelete: "CASCADE",
      });

      Machine.hasMany(models.MachinePdf, {
        foreignKey: "machineId",
        as: "pdfs",
        onDelete: "CASCADE",
      });
    }
  }

  // Define the machine catalog columns.
  Machine.init(
    {
      // Store the public machine name.
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      // Store the manufacturer model identifier.
      model: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      // Store the catalog division that owns this machine.
      division: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: "chint",
      },

      // Store the optional machine description.
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      // Link the machine to its category.
      categoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      // Store the primary machine image URL.
      image: {
        type: DataTypes.STRING,
      },

      // Store the optional machine video URL.
      video: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },

      // Store optional display labels and technical summary fields.
      badge: {
        type: DataTypes.STRING,
      },

      machineType: {
        type: DataTypes.STRING,
      },

      power: {
        type: DataTypes.STRING,
      },

      precision: {
        type: DataTypes.STRING,
      },

      availability: {
        type: DataTypes.STRING,
      },

      // Track public detail-page views for ranking widgets.
      viewCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },

    },
    {
      sequelize,
      modelName: "Machine",
      tableName: "machines",
    },
  );

  // Return the initialized model.
  return Machine;
};
