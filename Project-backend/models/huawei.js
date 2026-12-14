// Enable strict JavaScript behavior in this model file.
"use strict";

// Import Sequelize's model base class.
const { Model } = require("sequelize");

// Export the model factory consumed by models/index.js.
module.exports = (sequelize, DataTypes) => {
  class Huawei extends Model {
    // Connect a product to its category, gallery images, and PDFs.
    static associate(models) {
      Huawei.belongsTo(models.HuaweiCategory, { foreignKey: "categoryId", as: "category" });
      Huawei.hasMany(models.ProductImage, { foreignKey: "productId", as: "images" });
      Huawei.hasMany(models.ProductPdf, { foreignKey: "productId", as: "pdfs" });
    }
  }

  // Define Huawei catalog columns and map them to the catalog schema.
  Huawei.init({
    // Use product_id as the database primary key while exposing id in JavaScript.
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true, field: "product_id" },
    // Keep the primary category relationship.
    categoryId: { type: DataTypes.BIGINT, allowNull: false, field: "category_id" },
    // Store additional category relationships for hierarchical catalog pages.
    categoryIds: { type: DataTypes.ARRAY(DataTypes.BIGINT), allowNull: false, defaultValue: [], field: "category_ids" },
    // Store the product brand displayed in catalog details.
    brandName: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "Huawei", field: "brand_name" },
    // Store the manufacturer model code and product title.
    modelCode: { type: DataTypes.STRING(150), allowNull: false, unique: true, field: "model_code" },
    productName: { type: DataTypes.STRING(200), allowNull: false, field: "product_name" },
    slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
    // Store optional summary and full description text.
    shortDescription: { type: DataTypes.STRING(500), allowNull: true, field: "short_description" },
    description: { type: DataTypes.TEXT, allowNull: true },
    // Store the primary product image URL.
    baseImageUrl: { type: DataTypes.STRING(1000), allowNull: true, field: "base_image_url" },
    // Control catalog visibility and ordering.
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "PUBLISHED" },
    displayOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: "display_order" },
  }, { sequelize, modelName: "Huawei", tableName: "huawei", schema: "huawei_catalog", createdAt: "created_at", updatedAt: "updated_at" });

  // Return the initialized product model.
  return Huawei;
};
