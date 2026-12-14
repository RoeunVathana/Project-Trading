// Import the Category and Machine Sequelize models.
const { Category, Machine } = require("../models");
// Import Sequelize helpers used for COUNT and SUM database functions.
const { fn, col } = require("sequelize");
// Import the shared error logger and error-response helper.
const { logError } = require("../middlewares/LogError");

// These are the only category fields accepted from request bodies.
const CATEGORY_FIELDS = ["name", "division", "description", "status"];
// Only these two catalog divisions are valid in this application.
const CATALOG_DIVISIONS = new Set(["chint", "factory"]);

// Convert a route ID into a safe positive integer.
const parseCategoryId = (value) => {
  // Reject missing values, non-strings, decimals, and non-numeric text.
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  // Convert the validated string to a JavaScript number.
  const id = Number(value);
  // Accept only safe positive integers; return null for invalid values.
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Validate and normalize a category request body.
const parseCategoryPayload = (body, requireName = false) => {
  // Requests must contain a normal object, not null, an array, or a primitive.
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  // Store only validated fields in this object.
  const values = {};
  // Process each field that the API allows.
  for (const field of CATEGORY_FIELDS) {
    // Ignore fields that were not sent by the client.
    if (!Object.prototype.hasOwnProperty.call(body, field)) continue;
    // Read the submitted value for the current field.
    const value = body[field];

    // Division needs special validation and lowercase normalization.
    if (field === "division") {
      // The division must be text and must be one of the supported divisions.
      if (
        typeof value !== "string" ||
        !CATALOG_DIVISIONS.has(value.trim().toLowerCase())
      ) {
        return { error: "division must be either chint or factory." };
      }
      // Save a trimmed lowercase division value.
      values.division = value.trim().toLowerCase();
      // Continue with the next field in the loop.
      continue;
    }

    // Category names need to be non-empty strings.
    if (field === "name") {
      // Reject missing names and values that contain only spaces.
      if (typeof value !== "string" || !value.trim()) {
        return { error: "name is required and must be a non-empty string." };
      }
      // Remove spaces from the beginning and end of the name.
      const name = value.trim();
      // Prevent names that are too long for the database column.
      if (name.length > 100)
        return { error: "name cannot exceed 100 characters." };
      // Add the normalized name to the validated payload.
      values.name = name;
      // Continue with the next field in the loop.
      continue;
    }

    // Descriptions may be text or null.
    if (field === "description") {
      // Reject numbers, objects, arrays, and other invalid description values.
      if (value !== null && typeof value !== "string") {
        return { error: "description must be a string or null." };
      }
      // Trim text and preserve an explicit null value.
      values.description = typeof value === "string" ? value.trim() : null;
      // Continue with the next field in the loop.
      continue;
    }

    // The remaining supported field is the category status.
    // Only active and inactive values are accepted.
    if (value !== "active" && value !== "inactive") {
      return { error: "status must be either active or inactive." };
    }
    // Save the validated status.
    values.status = value;
  }

  // Creation requires a category name even if the general parser accepted other fields.
  if (requireName && !Object.prototype.hasOwnProperty.call(values, "name")) {
    return { error: "name is required." };
  }
  // Reject empty update requests and requests containing only unsupported fields.
  if (Object.keys(values).length === 0) {
    return { error: "Provide at least one supported category field." };
  }

  // Return the cleaned values to the controller.
  return { values };
};

// Return all categories, optionally filtered by catalog division.
const getCategories = async (req, res) => {
  try {
    // Start with no database filters.
    const where = {};
    // Apply a division filter only when the client supplied one.
    if (req.query.division !== undefined && req.query.division !== "") {
      // Normalize the query parameter before validation.
      const division = String(req.query.division).trim().toLowerCase();
      // Reject unsupported divisions with a client error.
      if (!CATALOG_DIVISIONS.has(division)) {
        return res.status(400).json({
          success: false,
          message: "division must be either chint or factory.",
        });
      }
      // Add the validated division to the Sequelize WHERE object.
      where.division = division;
    }
    // Query categories newest first.
    const categories = await Category.findAll({
      where,
      order: [["id", "DESC"]],
    });
    // Return the categories using the standard success response shape.
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    // Log database errors and return a safe error response.
    return logError("Category", error, res, "Unable to retrieve categories.");
  }
};

// Return active categories ranked by machine views and machine count.
const getTopCategories = async (req, res) => {
  try {
    // Use five records by default, or read the requested limit from the query string.
    const requestedLimit =
      req.query.limit === undefined ? 5 : Number(req.query.limit);
    // The limit must be a positive integer.
    if (!Number.isSafeInteger(requestedLimit) || requestedLimit < 1) {
      return res.status(400).json({
        success: false,
        message: "limit must be a positive integer.",
      });
    }

    // Never allow the public endpoint to return more than ten categories.
    const limit = Math.min(requestedLimit, 10);
    // Top categories must be active.
    const where = { status: "active" };
    // Apply the optional division filter.
    if (req.query.division !== undefined && req.query.division !== "") {
      // Normalize the division query value.
      const division = String(req.query.division).trim().toLowerCase();
      // Reject invalid division values.
      if (!CATALOG_DIVISIONS.has(division)) {
        return res.status(400).json({
          success: false,
          message: "division must be either chint or factory.",
        });
      }
      // Add the validated division filter.
      where.division = division;
    }
    // Ask Sequelize for category ranking data.
    const categories = await Category.findAll({
      // Filter by active status and optional division.
      where,
      // Select category identity plus calculated statistics.
      attributes: [
        "id",
        "name",
        "division",
        // Count related machines for every category.
        [fn("COUNT", col("machines.id")), "machineCount"],
        // Sum related machine view counts for every category.
        [fn("SUM", col("machines.viewCount")), "viewCount"],
      ],
      // Join each category to its machines.
      include: [
        {
          model: Machine,
          as: "machines",
          attributes: [],
          // Require a related machine so empty categories are excluded.
          required: true,
        },
      ],
      // Group calculated values by category.
      group: ["Category.id", "Category.name", "Category.division"],
      // Rank first by views and then by number of machines.
      order: [
        [fn("SUM", col("machines.viewCount")), "DESC"],
        [fn("COUNT", col("machines.id")), "DESC"],
      ],
      // Limit the number of returned categories.
      limit,
      // Avoid an unnecessary subquery around the grouped query.
      subQuery: false,
    });

    // Return ranking data with numeric statistic values.
    return res.status(200).json({
      success: true,
      data: categories.map((category) => {
        // Convert the Sequelize model instance to a plain object.
        const record = category.toJSON();
        // Preserve category data and normalize aggregate values.
        return {
          ...record,
          machineCount: Number(record.machineCount || 0),
          viewCount: Number(record.viewCount || 0),
        };
      }),
    });
  } catch (error) {
    // Log ranking-query errors and return a safe response.
    return logError(
      "Category",
      error,
      res,
      "Unable to retrieve top categories.",
    );
  }
};

// Return one category by its numeric ID.
const getCategoryById = async (req, res) => {
  try {
    // Validate the ID received from the URL.
    const id = parseCategoryId(req.params.id);
    // Stop when the ID is missing or invalid.
    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: "id must be a positive integer." });
    }

    // Find the category in the database.
    const category = await Category.findByPk(id);
    // Return 404 when the category does not exist.
    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    }
    // Return the found category.
    return res.status(200).json({ success: true, data: category });
  } catch (error) {
    // Log unexpected database errors.
    return logError("Category", error, res, "Unable to retrieve the category.");
  }
};

// Create a new category.
const createCategory = async (req, res) => {
  try {
    // Validate the request body and require a name for creation.
    const { values, error } = parseCategoryPayload(req.body, true);
    // Return validation errors without touching the database.
    if (error) return res.status(400).json({ success: false, message: error });

    // Check whether another category already uses this name.
    const existingCategory = await Category.findOne({
      where: { name: values.name },
    });
    // Prevent duplicate category names.
    if (existingCategory) {
      return res
        .status(409)
        .json({ success: false, message: "Category name already exists." });
    }

    // Insert the cleaned category values into the database.
    const category = await Category.create(values);
    // Return the newly created record with HTTP 201.
    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    // Log unexpected creation errors.
    return logError("Category", error, res, "Unable to create the category.");
  }
};

// Update an existing category.
const updateCategory = async (req, res) => {
  try {
    // Validate the category ID from the URL.
    const id = parseCategoryId(req.params.id);
    // Reject invalid IDs before querying the database.
    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: "id must be a positive integer." });
    }

    // Validate the partial update body.
    const { values, error } = parseCategoryPayload(req.body);
    // Return body-validation errors to the client.
    if (error) return res.status(400).json({ success: false, message: error });

    // Load the category that should be updated.
    const category = await Category.findByPk(id);
    // Return 404 when the record does not exist.
    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    }

    // Check for a duplicate name only when the name is being changed.
    if (values.name) {
      // Search for another record with the requested name.
      const existingCategory = await Category.findOne({
        where: { name: values.name },
      });
      // Do not allow the name to conflict with a different category.
      if (existingCategory && existingCategory.id !== category.id) {
        return res
          .status(409)
          .json({ success: false, message: "Category name already exists." });
      }
    }

    // Apply the validated values to the existing record.
    await category.update(values);
    // Return the updated category.
    return res.status(200).json({ success: true, data: category });
  } catch (error) {
    // Log unexpected update errors.
    return logError("Category", error, res, "Unable to update the category.");
  }
};

// Delete a category when no machine is using it.
const deleteCategory = async (req, res) => {
  try {
    // Validate the category ID from the URL.
    const id = parseCategoryId(req.params.id);
    // Reject invalid IDs before querying the database.
    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: "id must be a positive integer." });
    }

    // Load the category that should be deleted.
    const category = await Category.findByPk(id);
    // Return 404 when the category does not exist.
    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    }

    // Count machines that still reference this category.
    const machineCount = await Machine.count({ where: { categoryId: id } });
    // Prevent deletion when related machines would be left without a category.
    if (machineCount > 0) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete a category that is assigned to machines.",
      });
    }

    // Delete the unused category.
    await category.destroy();
    // Confirm successful deletion.
    return res
      .status(200)
      .json({ success: true, message: "Category deleted." });
  } catch (error) {
    // Log unexpected deletion errors.
    return logError("Category", error, res, "Unable to delete the category.");
  }
};

// Export controller functions so the route file can register them with Express.
module.exports = {
  // Public category list endpoint handler.
  getCategories,
  // Public top-category statistics endpoint handler.
  getTopCategories,
  // Public category detail endpoint handler.
  getCategoryById,
  // Protected category creation handler.
  createCategory,
  // Protected category update handler.
  updateCategory,
  // Protected category deletion handler.
  deleteCategory,
};
