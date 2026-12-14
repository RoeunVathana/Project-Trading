// Import Sequelize's base model class.
const { Model } = require("sequelize");

// Export the machine PDF model factory.
module.exports = (sequelize, DataTypes) => {
  class MachinePdf extends Model {
    // Link a PDF back to its machine.
    static associate(models) {
      MachinePdf.belongsTo(models.Machine, {
        foreignKey: "machineId",
        as: "machine",
      });
    }
  }

  // Define PDF metadata columns.
  MachinePdf.init(
    {
      // Store the owning machine ID.
      machineId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      // Store the original display filename.
      fileName: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      // Store the public download path.
      filePath: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      // Store the uploaded file size when available.
      fileSize: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "MachinePdf",
      tableName: "machine_pdfs",
    }
  );

  // Return the initialized model.
  return MachinePdf;
};
