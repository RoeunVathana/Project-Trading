const { ProjectReference } = require("../models");
const createCrudController = require("../utils/crudController");
const { removeImage } = require("../utils/Upload");
const { logError } = require("../middlewares/LogError");

const controller = createCrudController({
  model: ProjectReference,
  resourceName: "Project reference",
  uploadedImageField: "image",
  cleanupFileFields: ["image"],
  removeStoredFile: removeImage,
  requiredFields: ["division", "referenceCode", "title"],
  fields: {
    division: { type: "string", allowedValues: ["chint", "huawei"] },
    referenceCode: { type: "string" },
    title: { type: "string" },
    category: { type: "string", nullable: true },
    sector: { type: "string", nullable: true },
    country: { type: "string", nullable: true },
    region: { type: "string", nullable: true },
    location: { type: "string", nullable: true },
    stateCity: { type: "string", nullable: true },
    monthYear: { type: "string", nullable: true },
    scale: { type: "string", nullable: true },
    year: { type: "integer", min: 0 },
    description: { type: "string", nullable: true },
    image: { type: "string", nullable: true },
    status: { type: "string", nullable: true },
    capacityKw: { type: "number", min: 0, nullable: true },
    locationCount: { type: "integer", min: 0 },
    storageKwh: { type: "number", min: 0, nullable: true },
    specs: { type: "string", nullable: true },
    sourceUrl: { type: "string", nullable: true },
    displayOrder: { type: "integer", min: 0 },
    isPublished: { type: "boolean" },
  },
  order: [["displayOrder", "ASC"], ["id", "DESC"]],
});

const defaultGetById = controller.getById;

controller.getById = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return defaultGetById(req, res);

  try {
    const where = { id };
    if (req.projectReferenceDivision) where.division = req.projectReferenceDivision;
    if (!req.get("authorization")) where.isPublished = true;
    const record = await ProjectReference.findOne({ where });
    if (!record) {
      return res.status(404).json({ success: false, message: "Project reference not found." });
    }
    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    return logError("ProjectReference_retrieve", error, res, "Unable to retrieve project reference.");
  }
};

const ensureDivision = async (req, res, division) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return true;

  const record = await ProjectReference.findByPk(id, { attributes: ["id", "division"] });
  if (!record || record.division !== division) {
    res.status(404).json({ success: false, message: "Project reference not found." });
    return false;
  }
  return true;
};

controller.getAll = async (req, res) => {
  const division = String(req.projectReferenceDivision || req.query.division || "").trim().toLowerCase();
  if (division && !["chint", "huawei"].includes(division)) {
    return res.status(400).json({
      success: false,
      message: "division must be chint or huawei.",
    });
  }

  const isPublicRequest = !req.get("authorization");
  const onlyPublished = isPublicRequest || String(req.query.published).toLowerCase() === "true";

  try {
    const where = {};
    if (division) where.division = division;
    if (onlyPublished) where.isPublished = true;

    const records = await ProjectReference.findAll({
      where: Object.keys(where).length ? where : undefined,
      order: [["displayOrder", "ASC"], ["id", "DESC"]],
    });
    return res.status(200).json({ success: true, data: records });
  } catch (error) {
    return logError("ProjectReference_retrieve", error, res, "Unable to retrieve project references.");
  }
};

controller.forDivision = (division) => ({
  getAll: (req, res) => {
    req.projectReferenceDivision = division;
    return controller.getAll(req, res);
  },
  getById: (req, res) => {
    req.projectReferenceDivision = division;
    return controller.getById(req, res);
  },
  create: (req, res) => {
    req.body = { ...(req.body || {}), division };
    return controller.create(req, res);
  },
  update: async (req, res) => {
    if (!(await ensureDivision(req, res, division))) return undefined;
    req.projectReferenceDivision = division;
    req.body = { ...(req.body || {}), division };
    return controller.update(req, res);
  },
  remove: async (req, res) => {
    if (!(await ensureDivision(req, res, division))) return undefined;
    req.projectReferenceDivision = division;
    return controller.remove(req, res);
  },
});

module.exports = controller;
