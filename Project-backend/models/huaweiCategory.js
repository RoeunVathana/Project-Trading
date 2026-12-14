// Enable strict JavaScript behavior in this model file.
"use strict";

// Import Sequelize's model base class.
const { Model } = require("sequelize");

// Export the category model factory.
module.exports = (sequelize, DataTypes) => {
  class HuaweiCategory extends Model {
    // Connect each category to its parent, children, and products.
    static associate(models) {
      HuaweiCategory.belongsTo(HuaweiCategory, { foreignKey: "parentId", as: "parent" });
      HuaweiCategory.hasMany(HuaweiCategory, { foreignKey: "parentId", as: "children" });
      HuaweiCategory.hasMany(models.Huawei, { foreignKey: "categoryId", as: "products" });
    }
  }

  // Define hierarchical category columns and catalog schema options.
  HuaweiCategory.init({
    // Use category_id as the database primary key.
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true, field: "category_id" },
    // Optional parent enables nested category navigation.
    parentId: { type: DataTypes.BIGINT, allowNull: true, field: "parent_id" },
    // Store the public category label and unique URL slug.
    name: { type: DataTypes.STRING(150), allowNull: false },
    slug: { type: DataTypes.STRING(180), allowNull: false, unique: true },
    // Store optional category text and display ordering.
    description: { type: DataTypes.TEXT, allowNull: true },
    displayOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: "display_order" },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: "is_active" },
  }, { sequelize, modelName: "HuaweiCategory", tableName: "category_huawei", schema: "huawei_catalog", createdAt: "created_at", updatedAt: "updated_at" });

  // Return the initialized category model.
  return HuaweiCategory;
};
