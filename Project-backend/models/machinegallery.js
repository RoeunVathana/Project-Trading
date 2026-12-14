// Import Sequelize's base model class.
const { Model } = require("sequelize");

// Export the machine gallery model factory.
module.exports = (sequelize, DataTypes) => {
  class MachineGallery extends Model {
    // Link a gallery image back to its machine.
    static associate(models) {
      MachineGallery.belongsTo(models.Machine, {
        foreignKey: "machineId",
        as: "machine",
      });
    }
  }

  // Define the image URL and its display order.
  MachineGallery.init(
    {
      // Store the owning machine ID.
      machineId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      // Store the public URL for the gallery image.
      imageUrl: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      // Control the order in which images are displayed.
      sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: "MachineGallery",
      tableName: "machine_galleries",
    },
  );

  // Return the initialized model.
  return MachineGallery;
};
