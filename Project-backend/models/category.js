// Import Sequelize's base model class for the category definition.
const { Model } = require("sequelize");

// Export a factory so the loader can initialize this model with one connection.
module.exports = (sequelize, DataTypes) => {
  class Category extends Model {
    // Connect categories to the machines that use them.
    static associate(models) {
      Category.hasMany(models.Machine, {
        foreignKey: "categoryId",
        as: "machines",
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      });
    }
  }

  // Define category columns and database options.
  Category.init(
    {
      // Human-readable category name.
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },

      // Catalog division that owns this category.
      division: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: "chint",
      },

      // Optional text shown with the category.
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      // Control whether the category is active in the catalog.
      status: {
        type: DataTypes.ENUM("active", "inactive"),
        allowNull: false,
        defaultValue: "active",
      },
    },
    {
      sequelize,
      modelName: "Category",
      tableName: "categories",
    },
  );

  // Return the initialized model to the Sequelize loader.
  return Category;
};
