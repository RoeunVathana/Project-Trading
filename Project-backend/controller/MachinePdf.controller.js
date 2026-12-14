// Load the machine parent and PDF child models.
const { Machine, MachinePdf } = require("../models");
// Reuse standard CRUD validation and response handling.
const createCrudController = require("../utils/crudController");
// Build PDF metadata and remove stored files safely.
const { getPdfMetadata, getPdfUrl, removePdf } = require("../utils/PdfUpload");

// Configure machine PDF fields and upload cleanup behavior.
module.exports = createCrudController({
  model: MachinePdf,
  resourceName: "Machine PDF",
  uploadedFileFields: getPdfMetadata,
  removeUploadedFile: (file) => removePdf(getPdfUrl(file)),
  cleanupFileFields: ["filePath"],
  removeStoredFile: removePdf,
  parentModel: Machine,
  parentField: "machineId",
  requiredFields: ["machineId", "fileName", "filePath"],
  fields: {
    machineId: { type: "id" },
    fileName: { type: "string" },
    filePath: { type: "string" },
    fileSize: { type: "integer", min: 0, nullable: true },
  },
});
