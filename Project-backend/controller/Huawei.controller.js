// Load the Huawei product and category models used by this controller.
const { Huawei, HuaweiCategory } = require("../models");
// Reuse the shared CRUD behavior for normal list/create/update/delete requests.
const createCrudController = require("../utils/crudController");
// Remove an old base image when a product image is replaced or deleted.
const { removeImage } = require("../utils/Upload");
// Build the category lookup that supports both direct and array category links.
const { Op } = require("sequelize");

// Include a short category object in product responses.
const include = [{ model: HuaweiCategory, as: "category", attributes: ["id", "name", "slug"] }];

// Configure reusable CRUD handlers and the fields accepted by the dashboard.
module.exports = createCrudController({
  model: Huawei,
  resourceName: "Huawei product",
  parentModel: HuaweiCategory,
  parentField: "categoryId",
  parentResourceName: "Huawei category",
  include,
  uploadedImageField: "baseImageUrl",
  cleanupFileFields: ["baseImageUrl"],
  removeStoredFile: removeImage,
  requiredFields: ["categoryId", "modelCode", "productName", "slug"],
  fields: {
    categoryId: { type: "id" },
    categoryIds: { type: "idArray", nullable: true },
    brandName: { type: "string", nullable: true },
    modelCode: { type: "string" },
    productName: { type: "string" },
    slug: { type: "string" },
    shortDescription: { type: "string", nullable: true },
    description: { type: "string", nullable: true },
    baseImageUrl: { type: "string", nullable: true },
    status: { type: "string", allowedValues: ["DRAFT", "PUBLISHED", "ARCHIVED"] },
    displayOrder: { type: "integer", min: 0 },
  },
  order: [["displayOrder", "ASC"], ["id", "DESC"]],
});

// Keep the generic numeric-ID handler for the dashboard route.
const defaultGetById = module.exports.getById;

// Also allow the public route to request the first published product by category slug.
module.exports.getById = async (req, res) => {
  // Read the route value once so it can be treated as either an ID or a slug.
  const routeValue = String(req.params.id || "").trim();

  // Numeric values use the normal CRUD lookup.
  if (/^\d+$/.test(routeValue)) {
    return defaultGetById(req, res);
  }

  try {
    // Resolve the public category slug before searching products.
    const category = await HuaweiCategory.findOne({ where: { slug: routeValue } });
    if (!category) {
      return res.status(404).json({ success: false, message: "Huawei product category not found." });
    }

    // Return the first published product linked to this category.
    const record = await Huawei.findOne({
      where: {
        status: "PUBLISHED",
        [Op.or]: [
          { categoryId: category.id },
          { categoryIds: { [Op.contains]: [category.id] } },
        ],
      },
      include,
      order: [["displayOrder", "ASC"], ["id", "ASC"]],
    });

    if (!record) {
      return res.status(404).json({ success: false, message: "No published Huawei product was found in this category." });
    }

    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    // Return a safe API error if the category/product query fails.
    return res.status(500).json({ success: false, message: error.message || "Unable to retrieve Huawei product." });
  }
};
