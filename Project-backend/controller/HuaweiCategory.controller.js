// Load the self-referencing Huawei category model.
const { HuaweiCategory } = require("../models");
// Reuse validation and CRUD behavior for category management.
const createCrudController = require("../utils/crudController");

// Configure category fields and the optional parent category relationship.
module.exports = createCrudController({
  model: HuaweiCategory,
  resourceName: "Huawei category",
  parentModel: HuaweiCategory,
  parentField: "parentId",
  parentResourceName: "Huawei parent category",
  include: [{ model: HuaweiCategory, as: "parent", attributes: ["id", "name", "slug"] }],
  requiredFields: ["name", "slug"],
  fields: {
    parentId: { type: "id", nullable: true },
    name: { type: "string" },
    slug: { type: "string" },
    description: { type: "string", nullable: true },
    displayOrder: { type: "integer", min: 0 },
    isActive: { type: "boolean", nullable: true },
  },
  order: [["parentId", "ASC"], ["displayOrder", "ASC"], ["id", "ASC"]],
});
