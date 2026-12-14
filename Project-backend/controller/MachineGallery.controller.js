// Load the machine parent and gallery child models.
const { Machine, MachineGallery } = require("../models");
// Reuse standard CRUD validation and response handling.
const createCrudController = require("../utils/crudController");
// Remove gallery files when records are replaced or deleted.
const { removeImage } = require("../utils/Upload");

// Configure gallery fields and the required machine relationship.
module.exports = createCrudController({
  model: MachineGallery,
  resourceName: "Machine gallery item",
  uploadedImageField: "imageUrl",
  cleanupFileFields: ["imageUrl"],
  removeStoredFile: removeImage,
  parentModel: Machine,
  parentField: "machineId",
  requiredFields: ["machineId", "imageUrl"],
  fields: {
    machineId: { type: "id" },
    imageUrl: { type: "string" },
    sortOrder: { type: "integer", min: 0, nullable: true },
  },
});
