// Load the province project-detail model.
const { DistributionPartner } = require("../models");
// Reuse the shared CRUD validation and image-upload behavior.
const createCrudController = require("../utils/crudController");
// Remove replaced project images when a record is updated or deleted.
const { getImageUrl, removeImage } = require("../utils/Upload");
// Use the same safe error response format as the other controllers.
const { logError } = require("../middlewares/LogError");

// Accept only the statuses supported by the province filters.
const STATUS_VALUES = ["active", "closed", "moved", "unchecked"];
// Keep badge text consistent with the province list labels.
const STATUS_LABELS = {
  active: "Still have",
  closed: "Closed shop",
  moved: "Moved, stopped selling",
  unchecked: "Not checked",
};

// Parse a positive pagination number and fall back when the query is invalid.
const parsePageNumber = (value, fallback, maximum) => {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, maximum);
};

// Configure validated create/update fields for the project-detail table.
const controller = createCrudController({
  model: DistributionPartner,
  resourceName: "Distribution partner",
  uploadedImageField: "mainImage",
  uploadedFilesField: "galleryImageFiles",
  cleanupFileFields: ["mainImage"],
  removeStoredFile: removeImage,
  requiredFields: [
    "partnerCode",
    "provinceSlug",
    "provinceName",
    "name",
    "projectType",
    "status",
    "representative",
    "address",
  ],
  fields: {
    partnerCode: { type: "string" },
    provinceSlug: { type: "string" },
    provinceName: { type: "string" },
    name: { type: "string" },
    projectType: { type: "string" },
    projectFocus: { type: "string", nullable: true },
    status: { type: "string", allowedValues: STATUS_VALUES },
    statusLabel: { type: "string", nullable: true },
    representative: { type: "string" },
    representativeCode: { type: "string", nullable: true },
    address: { type: "string" },
    dateInstalled: { type: "date", nullable: true },
    latitude: { type: "number", min: -90, nullable: true },
    longitude: { type: "number", min: -180, nullable: true },
    mapUrl: { type: "url", nullable: true },
    mainImage: { type: "string", nullable: true },
    galleryImages: { type: "json", array: true },
    description: { type: "string", nullable: true },
    isPublished: { type: "boolean" },
    displayOrder: { type: "integer", min: 0 },
  },
  order: [
    ["displayOrder", "ASC"],
    ["id", "DESC"],
  ],
});

// Fill the display label from status when an admin sends only the status value.
const applyStatusLabel = (req) => {
  const status = String(req.body?.status || "").trim().toLowerCase();
  if (status && !req.body?.statusLabel && STATUS_LABELS[status]) {
    req.body = { ...(req.body || {}), statusLabel: STATUS_LABELS[status] };
  }
};

// Merge uploaded gallery files with the URL list submitted by the dashboard.
const mergeGalleryImages = (req) => {
  const uploadedFiles = Array.isArray(req.galleryImageFiles) ? req.galleryImageFiles : [];
  if (!uploadedFiles.length) return;

  const rawGalleryImages = req.body?.galleryImages;
  let galleryImages = rawGalleryImages;
  if (typeof rawGalleryImages === "string" && rawGalleryImages.trim()) {
    try {
      galleryImages = JSON.parse(rawGalleryImages);
    } catch {
      // Leave invalid JSON untouched so the shared validator returns a clear error.
      return;
    }
  }
  if (!Array.isArray(galleryImages)) galleryImages = [];
  req.body = {
    ...(req.body || {}),
    galleryImages: [...galleryImages, ...uploadedFiles.map(getImageUrl)],
  };
};

// Preserve the generic create flow while adding the project-specific label default.
const defaultCreate = controller.create;
controller.create = (req, res) => {
  applyStatusLabel(req);
  mergeGalleryImages(req);
  return defaultCreate(req, res);
};

// Preserve the generic update flow while keeping status and badge text synchronized.
const defaultUpdate = controller.update;
controller.update = (req, res) => {
  applyStatusLabel(req);
  mergeGalleryImages(req);
  return defaultUpdate(req, res);
};

// Build safe list filters while keeping unpublished records private.
const buildListWhere = (req) => {
  const where = {};
  const provinceSlug = String(req.query.provinceSlug || "").trim().toLowerCase();
  const status = String(req.query.status || "").trim().toLowerCase();

  if (provinceSlug) where.provinceSlug = provinceSlug;
  if (status) where.status = status;
  if (!req.user || String(req.query.published).toLowerCase() === "true") {
    where.isPublished = true;
  } else if (String(req.query.published).toLowerCase() === "false") {
    where.isPublished = false;
  }

  return { where, status };
};

// List province projects with the same pagination contract used by the frontend.
controller.getAll = async (req, res) => {
  const { where, status } = buildListWhere(req);
  if (status && !STATUS_VALUES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `status must be one of: ${STATUS_VALUES.join(", ")}.`,
    });
  }

  const page = parsePageNumber(req.query.page, 1, Number.MAX_SAFE_INTEGER);
  const limit = parsePageNumber(req.query.limit, 6, 100);

  try {
    const result = await DistributionPartner.findAndCountAll({
      where,
      order: [
        ["displayOrder", "ASC"],
        ["id", "DESC"],
      ],
      limit,
      offset: (page - 1) * limit,
    });
    const totalPages = Math.max(1, Math.ceil(result.count / limit));

    return res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total: result.count,
        totalPages,
      },
    });
  } catch (error) {
    return logError(
      "DistributionPartner_retrieve",
      error,
      res,
      "Unable to retrieve distribution partners.",
    );
  }
};

// Return one public project-detail record without exposing unpublished data.
controller.getById = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: "id must be a positive integer." });
  }

  try {
    const where = { id };
    if (!req.user) where.isPublished = true;
    const record = await DistributionPartner.findOne({ where });
    if (!record) {
      return res.status(404).json({ success: false, message: "Distribution partner not found." });
    }
    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    return logError(
      "DistributionPartner_retrieve",
      error,
      res,
      "Unable to retrieve distribution partner.",
    );
  }
};

// Export the configured list/detail/CRUD handlers for the route module.
module.exports = controller;
