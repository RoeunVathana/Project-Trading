// Load the machine model and related category/gallery/spec models.
const {
  Machine,
  MachineGallery,
  MachineSpec,
  Category,
} = require("../models");
// Use Sequelize operators for search filters and case-insensitive matching.
const { Op, col, fn, where } = require("sequelize");
// Load upload URL and cleanup helpers for machine media.
const {
  getImageUrl,
  getVideoUrl,
  removeImage,
  removeVideo,
} = require("../utils/Upload");
// Send database errors through the shared API logger.
const { logError } = require("../middlewares/LogError");

// List machine columns that may be accepted from request bodies.
const MACHINE_FIELDS = [
  "name",
  "model",
  "division",
  "description",
  "categoryId",
  "image",
  "video",
  "badge",
  "machineType",
  "power",
  "precision",
  "availability",
];

// These fields are required when a machine is first created.
const REQUIRED_FIELDS = ["name", "model", "categoryId"];
// Name and model cannot be empty strings during create or update.
const REQUIRED_STRING_FIELDS = ["name", "model"];
// Restrict machine catalog records to the supported divisions.
const CATALOG_DIVISIONS = new Set(["chint", "factory"]);
// Keep list responses small and predictable.
const MACHINE_PAGE_SIZE = 10;
// Prevent unbounded page numbers from producing expensive queries.
const MAX_MACHINE_PAGE = 100_000;

// Describe the category relation included in machine responses.
const categoryAssociation = () => ({
  model: Category,
  as: "category",
  attributes: ["id", "name", "division", "description", "status"],
});

// Build the related records requested by machine list and detail endpoints.
const machineIncludes = ({ includeGallery = true } = {}) => {
  // Always include the machine category.
  const includes = [categoryAssociation()];

  // Gallery data is optional for smaller list responses.
  if (includeGallery) {
    includes.push({
      model: MachineGallery,
      as: "gallery",
      separate: true,
      order: [["id", "DESC"]],
    });
  }

  // Specifications are always included and sorted by their configured order.
  includes.push({
    model: MachineSpec,
    as: "specs",
    separate: true,
    order: [
      ["sortOrder", "ASC"],
      ["id", "ASC"],
    ],
  });

  return includes;
};

// Merge normal body fields with URLs generated for newly uploaded media.
const getMachineBody = (req) => {
  // Copy the body so request data is not mutated while normalizing it.
  const body = { ...(req.body || {}) };
  if (req.file) body.image = getImageUrl(req.file);
  if (req.videoFile) body.video = getVideoUrl(req.videoFile);
  else if (
    body.removeVideo === true ||
    String(body.removeVideo).toLowerCase() === "true"
  ) {
    body.video = null;
  }
  // removeVideo is a command for this request, not a database column.
  delete body.removeVideo;
  return body;
};

// Delete media that was uploaded before a later validation/database failure.
const discardUploadedMedia = (req) => {
  if (req.file) removeImage(getImageUrl(req.file));
  if (req.videoFile) removeVideo(getVideoUrl(req.videoFile));
};

// Convert a route or body value into a safe positive integer ID.
const parseMachineId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Validate and normalize fields accepted by machine create/update requests.
const parseMachinePayload = (body, requireRequiredFields = false) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  // Build a clean payload containing only known machine fields.
  const values = {};

  // Process every supported field using its field-specific validation rules.
  for (const field of MACHINE_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) continue;

    const value = body[field];
    // Normalize the catalog division to lower case.
    if (field === "division") {
      if (typeof value !== "string" || !CATALOG_DIVISIONS.has(value.trim().toLowerCase())) {
        return { error: "division must be either chint or factory." };
      }
      values.division = value.trim().toLowerCase();
      continue;
    }
    // Convert categoryId to a positive integer before querying the database.
    if (field === "categoryId") {
      const categoryId = parseMachineId(value);
      if (!categoryId) {
        return { error: "categoryId must be a positive integer." };
      }
      values.categoryId = categoryId;
      continue;
    }

    // Optional text fields may be explicitly cleared with null.
    if (value === null && !REQUIRED_STRING_FIELDS.includes(field)) {
      values[field] = null;
      continue;
    }

    if (typeof value !== "string") {
      return {
        error: `${field} must be a string${REQUIRED_STRING_FIELDS.includes(field) ? "" : " or null"}.`,
      };
    }

    const trimmedValue = value.trim();
    if (REQUIRED_STRING_FIELDS.includes(field) && !trimmedValue) {
      return { error: `${field} is required.` };
    }

    values[field] = trimmedValue;
  }

  // Creation requires the minimum machine identity fields.
  if (requireRequiredFields) {
    for (const field of REQUIRED_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(values, field)) {
        return { error: `${field} is required.` };
      }
    }
  }

  // Reject empty updates so a request cannot silently do nothing.
  if (Object.keys(values).length === 0) {
    return { error: "Provide at least one supported machine field." };
  }

  return { values };
};

// Keep all machine database failures in one response/logging path.
const handleDatabaseError = (res, message, error) => {
  return logError("Machine", error, res, message);
};

// Return a filtered and paginated machine catalog.
const getMachines = async (req, res) => {
  try {
    // Default to the first page when the caller does not provide page.
    const pageValue = req.query.page === undefined ? "1" : req.query.page;
    const page = Number(pageValue);
    if (!Number.isSafeInteger(page) || page < 1 || page > MAX_MACHINE_PAGE) {
      return res.status(400).json({
        success: false,
        message: `page must be an integer between 1 and ${MAX_MACHINE_PAGE}.`,
      });
    }

    // Store SQL conditions separately so they can be combined with AND.
    const filters = [];
    const queryFields = ["name", "model", "description", "machineType"];

    // Validate and apply the optional division filter.
    const requestedDivision = req.query.division;
    if (requestedDivision !== undefined && requestedDivision !== "") {
      if (
        typeof requestedDivision !== "string" ||
        !CATALOG_DIVISIONS.has(requestedDivision.trim().toLowerCase())
      ) {
        return res.status(400).json({
          success: false,
          message: "division must be either chint or factory.",
        });
      }
      filters.push({ division: requestedDivision.trim().toLowerCase() });
    }

    // Search selected text columns with case-insensitive partial matching.
    for (const field of queryFields) {
      const queryValue = req.query[field];
      if (queryValue === undefined || queryValue === "") continue;

      if (typeof queryValue !== "string") {
        return res.status(400).json({
          success: false,
          message: `The ${field} filter must be a string.`,
        });
      }

      const normalizedValue = queryValue.trim().toLowerCase();
      if (!normalizedValue) continue;

      filters.push(
        where(fn("LOWER", col(field)), {
          [Op.like]: `%${normalizedValue}%`,
        }),
      );
    }

    // Category name uses the joined category table instead of a machine column.
    const categoryFilters = [];
    const categoryName = req.query.category;
    if (categoryName !== undefined && categoryName !== "") {
      if (typeof categoryName !== "string") {
        return res.status(400).json({
          success: false,
          message: "The category filter must be a string.",
        });
      }

      const normalizedCategory = categoryName.trim().toLowerCase();
      if (normalizedCategory) {
        categoryFilters.push(
          where(fn("LOWER", col("category.name")), normalizedCategory),
        );
      }
    }

    // Apply an exact category ID filter when one is supplied.
    const categoryId = req.query.categoryId;
    if (categoryId !== undefined && categoryId !== "") {
      const parsedCategoryId = parseMachineId(categoryId);
      if (!parsedCategoryId) {
        return res.status(400).json({
          success: false,
          message: "categoryId must be a positive integer.",
        });
      }
      filters.push({ categoryId: parsedCategoryId });
    }

    // Build includes after all filters are validated.
    const includes = machineIncludes({
      includeGallery: String(req.query.includeGallery).toLowerCase() !== "false",
    });
    const categoryInclude = includes[0];
    if (categoryFilters.length) {
      categoryInclude.required = true;
      categoryInclude.where = { [Op.and]: categoryFilters };
    }

    // Fetch one page and a distinct count because gallery/spec joins can duplicate rows.
    const { count, rows: machines } = await Machine.findAndCountAll({
      where: filters.length ? { [Op.and]: filters } : undefined,
      include: includes,
      order: [["id", "DESC"]],
      limit: MACHINE_PAGE_SIZE,
      offset: (page - 1) * MACHINE_PAGE_SIZE,
      distinct: true,
    });
    return res.status(200).json({
      success: true,
      data: machines,
      pagination: {
        currentPage: page,
        pageSize: MACHINE_PAGE_SIZE,
        totalItems: count,
        totalPages: Math.ceil(count / MACHINE_PAGE_SIZE),
      },
    });
  } catch (error) {
    // Convert unexpected query failures into the standard API response.
    return handleDatabaseError(res, "Unable to retrieve machines.", error);
  }
};

// Return one machine with its category, gallery, and specifications.
const getMachineById = async (req, res) => {
  try {
    // Validate the route ID before querying Sequelize.
    const id = parseMachineId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Machine id must be a positive integer.",
      });
    }

    // Load the full machine detail graph.
    const machine = await Machine.findByPk(id, {
      include: machineIncludes(),
    });
    if (!machine) {
      return res
        .status(404)
        .json({ success: false, message: "Machine not found." });
    }

    return res.status(200).json({ success: true, data: machine });
  } catch (error) {
    // Handle lookup failures consistently.
    return handleDatabaseError(res, "Unable to retrieve the machine.", error);
  }
};

// Return the most-viewed machines for dashboard/homepage ranking widgets.
const getTopMachines = async (req, res) => {
  try {
    const requestedLimit =
      req.query.limit === undefined ? 5 : Number(req.query.limit);
    if (!Number.isSafeInteger(requestedLimit) || requestedLimit < 1) {
      return res.status(400).json({
        success: false,
        message: "limit must be a positive integer.",
      });
    }

    // Cap the requested limit to protect the public endpoint.
    const limit = Math.min(requestedLimit, 10);
    // Select only the fields needed by the ranking widget.
    const machines = await Machine.findAll({
      attributes: ["id", "name", "model", "categoryId", "viewCount"],
      include: [categoryAssociation()],
      order: [
        ["viewCount", "DESC"],
        ["id", "DESC"],
      ],
      limit,
    });

    return res.status(200).json({
      success: true,
      data: machines.map((machine) => ({
        ...machine.toJSON(),
        viewCount: Number(machine.viewCount || 0),
      })),
    });
  } catch (error) {
    // Return a safe error if ranking data cannot be loaded.
    return handleDatabaseError(res, "Unable to retrieve top machines.", error);
  }
};

// Increment the view counter after a valid machine page view.
const recordMachineView = async (req, res) => {
  try {
    const id = parseMachineId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Machine id must be a positive integer.",
      });
    }

    // Confirm that the machine exists before incrementing its counter.
    const machine = await Machine.findByPk(id, {
      attributes: ["id"],
    });
    if (!machine) {
      return res.status(404).json({
        success: false,
        message: "Machine not found.",
      });
    }

    // Increment atomically so concurrent page views are not lost.
    await Machine.increment("viewCount", {
      by: 1,
      where: { id },
    });
    return res
      .status(200)
      .json({ success: true, message: "Machine view recorded." });
  } catch (error) {
    // Log counter failures without exposing database details.
    return handleDatabaseError(
      res,
      "Unable to record the machine view.",
      error,
    );
  }
};

// Validate uploads and fields, then create a machine record.
const createMachine = async (req, res) => {
  try {
    // Combine uploaded media URLs with the submitted form values.
    const { values, error } = parseMachinePayload(getMachineBody(req), true);
    if (error) {
      discardUploadedMedia(req);
      return res.status(400).json({ success: false, message: error });
    }

    // Ensure the selected category exists before inserting the machine.
    const category = await Category.findByPk(values.categoryId);
    if (!category) {
      discardUploadedMedia(req);
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    }

    // Create the record and reload relationships for the response.
    const machine = await Machine.create(values);
    await machine.reload({ include: machineIncludes() });
    return res.status(201).json({ success: true, data: machine });
  } catch (error) {
    // Clean up uploaded files if creation fails after upload.
    discardUploadedMedia(req);
    return handleDatabaseError(res, "Unable to create the machine.", error);
  }
};

// Validate and apply a partial machine update.
const updateMachine = async (req, res) => {
  try {
    // Validate the target machine ID before processing uploads.
    const id = parseMachineId(req.params.id);
    if (!id) {
      discardUploadedMedia(req);
      return res.status(400).json({
        success: false,
        message: "Machine id must be a positive integer.",
      });
    }

    // Build an update payload from fields and optional new media.
    const { values, error } = parseMachinePayload(getMachineBody(req));
    if (error) {
      discardUploadedMedia(req);
      return res.status(400).json({ success: false, message: error });
    }

    // Load the existing record so old media can be cleaned up later.
    const machine = await Machine.findByPk(id);
    if (!machine) {
      discardUploadedMedia(req);
      return res
        .status(404)
        .json({ success: false, message: "Machine not found." });
    }

    // Validate a changed category before saving the update.
    if (Object.prototype.hasOwnProperty.call(values, "categoryId")) {
      const category = await Category.findByPk(values.categoryId);
      if (!category) {
        discardUploadedMedia(req);
        return res
          .status(404)
          .json({ success: false, message: "Category not found." });
      }
    }

    // Remember old media URLs so replaced files can be removed afterward.
    const previousImage = machine.image;
    const previousVideo = machine.video;
    // Save the new values and reload the full response graph.
    await machine.update(values);
    await machine.reload({ include: machineIncludes() });
    // Delete an old image only after the database now points elsewhere.
    if (previousImage && previousImage !== machine.image) {
      removeImage(previousImage);
    }
    // Apply the same replacement cleanup rule to videos.
    if (previousVideo && previousVideo !== machine.video) {
      removeVideo(previousVideo);
    }
    return res.status(200).json({ success: true, data: machine });
  } catch (error) {
    // Remove newly uploaded files when the update cannot be completed.
    discardUploadedMedia(req);
    return handleDatabaseError(res, "Unable to update the machine.", error);
  }
};

// Delete a machine and all media that belongs to it.
const deleteMachine = async (req, res) => {
  try {
    const id = parseMachineId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Machine id must be a positive integer.",
      });
    }

    const machine = await Machine.findByPk(id);
    if (!machine) {
      return res
        .status(404)
        .json({ success: false, message: "Machine not found." });
    }

    // Collect gallery URLs before cascading deletion removes child records.
    const galleryItems = await MachineGallery.findAll({
      where: { machineId: machine.id },
      attributes: ["imageUrl"],
    });
    // Delete the database record, then remove its stored media files.
    await machine.destroy();
    removeImage(machine.image);
    removeVideo(machine.video);
    galleryItems.forEach((item) => removeImage(item.imageUrl));
    return res.status(200).json({ success: true, message: "Machine deleted." });
  } catch (error) {
    return handleDatabaseError(res, "Unable to delete the machine.", error);
  }
};

// Export handlers consumed by the machine routes.
module.exports = {
  getMachines,
  getMachineById,
  getTopMachines,
  recordMachineView,
  createMachine,
  updateMachine,
  deleteMachine,
};
