// Import the shared error logger.
const { logError } = require("../middlewares/LogError");

// Parse one positive integer used by a composite key.
const parseId = (value) => {
  // Convert digit-only strings while preserving numeric values.
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  // Reject missing, unsafe, zero, and negative IDs.
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Convert a record to JSON and synthesize an ID for composite-key resources.
const serialize = (record, keyFields) => {
  // Use Sequelize's JSON conversion when available.
  const data = record.toJSON ? record.toJSON() : { ...record };
  // Create a dashboard-friendly ID when the database has no single ID column.
  if (data.id === undefined) data.id = keyFields.map((field) => data[field]).join("-");
  // Return the serializable record.
  return data;
};

// Build CRUD handlers for resources identified by multiple key columns.
const createCompositeCrudController = ({
  model,
  resourceName,
  keyFields,
  fields,
  requiredFields,
  includes,
  order = [],
}) => {
  // Validate fields supported by the composite resource.
  const parsePayload = (body, isCreate = false) => {
    // Require a normal object request body.
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { error: "Request body must be a JSON object." };
    }

    // Store only validated values.
    const values = {};
    // Validate every configured field.
    for (const [field, definition] of Object.entries(fields)) {
      if (!Object.prototype.hasOwnProperty.call(body, field)) continue;
      // Read the submitted value.
      const value = body[field];

      if (value === null && definition.nullable) {
        values[field] = null;
        continue;
      }

      // Validate a foreign-key ID.
      if (definition.type === "id") {
        const parsed = parseId(value);
        if (!parsed) return { error: `${field} must be a positive integer.` };
        values[field] = parsed;
      // Validate an integer field.
      } else if (definition.type === "integer") {
        const parsed = typeof value === "string" && /^-?\d+$/.test(value) ? Number(value) : value;
        if (!Number.isSafeInteger(parsed) || parsed < (definition.min ?? 0)) {
          return { error: `${field} must be an integer greater than or equal to ${definition.min ?? 0}.` };
        }
        values[field] = parsed;
      // Validate native or string booleans.
      } else if (definition.type === "boolean") {
        if (value === true || value === false) values[field] = value;
        else if (value === "true" || value === "false") values[field] = value === "true";
        else return { error: `${field} must be a boolean.` };
      // Validate and trim strings.
      } else if (definition.type === "string") {
        if (typeof value !== "string") return { error: `${field} must be a string${definition.nullable ? " or null" : ""}.` };
        const normalized = value.trim();
        if (requiredFields.includes(field) && !normalized) return { error: `${field} is required.` };
        if (definition.allowedValues && !definition.allowedValues.includes(normalized)) {
          return { error: `${field} must be one of: ${definition.allowedValues.join(", ")}.` };
        }
        values[field] = normalized;
      }
    }

    // Require every configured field during creation.
    if (isCreate) {
      for (const field of requiredFields) {
        if (!Object.prototype.hasOwnProperty.call(values, field)) return { error: `${field} is required.` };
      }
    }
    // Reject empty payloads.
    if (!Object.keys(values).length) return { error: "Provide at least one supported field." };
    // Return validated values.
    return { values };
  };

  // Build a WHERE object from all composite-key route fields.
  const getKeyValues = (source) => {
    const values = {};
    for (const field of keyFields) {
      const parsed = parseId(source[field]);
      if (!parsed) return null;
      values[field] = parsed;
    }
    return values;
  };

  // Find a record using the composite WHERE object.
  const findRecord = (source, options = {}) => {
    const where = getKeyValues(source);
    return where ? model.findOne({ where, ...options }) : null;
  };

  // Log a consistent composite-resource error.
  const reportError = (res, action, error) =>
    logError(`${resourceName}_${action}`, error, res, `Unable to ${action} ${resourceName.toLowerCase()}.`);

  // Return standard handlers for the composite resource.
  return {
    getAll: async (_req, res) => {
      try {
        // Load and serialize every record with configured relations.
        const records = await model.findAll({ include: includes, order });
        return res.status(200).json({ success: true, data: records.map((record) => serialize(record, keyFields)) });
      } catch (error) {
        return reportError(res, "retrieve", error);
      }
    },

    getById: async (req, res) => {
      try {
        // Find the requested composite-key record.
        const record = await findRecord(req.params, { include: includes });
        if (!record) return res.status(404).json({ success: false, message: `${resourceName} not found.` });
        return res.status(200).json({ success: true, data: serialize(record, keyFields) });
      } catch (error) {
        return reportError(res, "retrieve", error);
      }
    },

    create: async (req, res) => {
      try {
        // Validate and create a new composite record.
        const { values, error } = parsePayload(req.body, true);
        if (error) return res.status(400).json({ success: false, message: error });
        // Insert and reload the record with its relations.
        const record = await model.create(values);
        await record.reload({ include: includes });
        return res.status(201).json({ success: true, data: serialize(record, keyFields) });
      } catch (error) {
        return reportError(res, "create", error);
      }
    },

    update: async (req, res) => {
      try {
        // Find the record before applying the partial update.
        const record = await findRecord(req.params);
        if (!record) return res.status(404).json({ success: false, message: `${resourceName} not found.` });
        const { values, error } = parsePayload(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        await record.update(values);
        await record.reload({ include: includes });
        return res.status(200).json({ success: true, data: serialize(record, keyFields) });
      } catch (error) {
        return reportError(res, "update", error);
      }
    },

    remove: async (req, res) => {
      try {
        // Find the record before deleting it.
        const record = await findRecord(req.params);
        if (!record) return res.status(404).json({ success: false, message: `${resourceName} not found.` });
        await record.destroy();
        return res.status(200).json({ success: true, message: `${resourceName} deleted.` });
      } catch (error) {
        return reportError(res, "delete", error);
      }
    },
  };
};

// Export the composite CRUD factory.
module.exports = createCompositeCrudController;
