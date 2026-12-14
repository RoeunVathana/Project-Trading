// Load the Huawei product and its child catalog models.
const { Huawei, ProductImage, ProductPdf } = require("../models");
// Use the shared CRUD factory for both catalog resource types.
const createCrudController = require("../utils/crudController");
// Remove stored catalog images during replacement and deletion.
const { removeImage } = require("../utils/Upload");
// Build PDF metadata and remove stored PDF files safely.
const { getProductPdfMetadata, removePdf } = require("../utils/PdfUpload");

// Include the parent product summary with every image or PDF record.
const productInclude = [{
  model: Huawei,
  as: "product",
  attributes: ["id", "productName", "modelCode", "slug"],
}];

// Both child resources require a valid Huawei product ID.
const productFields = { productId: { type: "id" } };

// CRUD handlers for product gallery images.
const productImages = createCrudController({
  model: ProductImage,
  resourceName: "Huawei product image",
  parentModel: Huawei,
  parentField: "productId",
  parentResourceName: "Huawei product",
  include: productInclude,
  uploadedImageField: "imageUrl",
  cleanupFileFields: ["imageUrl"],
  removeStoredFile: removeImage,
  requiredFields: ["productId", "imageUrl"],
  fields: {
    ...productFields,
    imageUrl: { type: "string" },
    altText: { type: "string", nullable: true },
    description: { type: "string", nullable: true },
    isPrimary: { type: "boolean", nullable: true },
    displayOrder: { type: "integer", min: 0 },
  },
  order: [["displayOrder", "ASC"], ["id", "ASC"]],
});

// CRUD handlers for product specification/download PDFs.
const productPdfs = createCrudController({
  model: ProductPdf,
  resourceName: "Huawei product PDF",
  parentModel: Huawei,
  parentField: "productId",
  parentResourceName: "Huawei product",
  include: productInclude,
  uploadedFileFields: getProductPdfMetadata,
  removeUploadedFile: (file) => removePdf(`/pdf/${file.filename}`),
  cleanupFileFields: ["filePath"],
  removeStoredFile: removePdf,
  requiredFields: ["productId", "title", "originalFileName", "storedFileName", "filePath", "fileSizeBytes"],
  fields: {
    ...productFields,
    title: { type: "string" },
    description: { type: "string", nullable: true },
    originalFileName: { type: "string" },
    storedFileName: { type: "string" },
    filePath: { type: "string" },
    fileSizeBytes: { type: "integer", min: 0 },
    isPublished: { type: "boolean", nullable: true },
  },
  order: [["id", "DESC"]],
});

// Export both handlers for the catalog routes.
module.exports = { productImages, productPdfs };
