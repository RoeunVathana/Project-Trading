// Load Telegram support contact records.
const { TelegramSupport } = require("../models");
// Use the shared logger for consistent error responses.
const { logError } = require("../middlewares/LogError");

// Parse a route parameter into a positive integer record ID.
const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Normalize a Telegram username by removing an optional leading @.
const normalizeTelegramUsername = (value) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/^@/, "");
  if (!trimmed) return null;
  return /^[A-Za-z0-9_]{5,32}$/.test(trimmed) ? trimmed : null;
};

// Validate and normalize the fields accepted by support contact forms.
const parsePayload = (
  body,
  { requireLabel = false, requireUsername = false } = {},
) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  // Add only fields that were supplied and passed validation.
  const values = {};
  if (Object.prototype.hasOwnProperty.call(body, "label")) {
    if (typeof body.label !== "string" || !body.label.trim()) {
      return { error: "label is required and must be a non-empty string." };
    }
    if (body.label.trim().length > 100)
      return { error: "label cannot exceed 100 characters." };
    values.label = body.label.trim();
  } else if (requireLabel) {
    return { error: "label is required." };
  }

  if (Object.prototype.hasOwnProperty.call(body, "username")) {
    const username = normalizeTelegramUsername(body.username);
    if (!username) {
      return {
        error:
          "username must be a valid Telegram username, such as @your_username.",
      };
    }
    values.username = username;
  } else if (requireUsername) {
    return { error: "username is required." };
  }

  if (Object.prototype.hasOwnProperty.call(body, "isActive")) {
    if (typeof body.isActive === "boolean") values.isActive = body.isActive;
    else if (body.isActive === "true" || body.isActive === "false")
      values.isActive = body.isActive === "true";
    else return { error: "isActive must be true or false." };
  }

  if (Object.prototype.hasOwnProperty.call(body, "displayOrder")) {
    const displayOrder = Number(body.displayOrder);
    if (!Number.isSafeInteger(displayOrder) || displayOrder < 0) {
      return { error: "displayOrder must be a non-negative integer." };
    }
    values.displayOrder = displayOrder;
  }

  if (!Object.keys(values).length)
    return { error: "Provide at least one supported Telegram support field." };
  return { values };
};

// Return active support contacts with public t.me links.
const getPublicTelegramSupport = async (_req, res) => {
  try {
    const records = await TelegramSupport.findAll({
      where: { isActive: true },
      order: [
        ["displayOrder", "ASC"],
        ["id", "ASC"],
      ],
      attributes: ["id", "label", "username", "displayOrder"],
    });
    return res.status(200).json({
      success: true,
      data: records.map((record) => ({
        ...record.toJSON(),
        url: `https://t.me/${record.username}`,
      })),
    });
  } catch (error) {
    return logError(
      "TelegramSupportPublic",
      error,
      res,
      "Unable to retrieve Telegram support.",
    );
  }
};

// Return all support contacts for staff management.
const getTelegramSupport = async (_req, res) => {
  try {
    const records = await TelegramSupport.findAll({
      order: [
        ["displayOrder", "ASC"],
        ["id", "DESC"],
      ],
    });
    return res.status(200).json({ success: true, data: records });
  } catch (error) {
    return logError(
      "TelegramSupportList",
      error,
      res,
      "Unable to retrieve Telegram support records.",
    );
  }
};

// Create a new Telegram support contact.
const createTelegramSupport = async (req, res) => {
  try {
    const { values, error } = parsePayload(req.body, {
      requireLabel: true,
      requireUsername: true,
    });
    if (error) return res.status(400).json({ success: false, message: error });
    const record = await TelegramSupport.create(values);
    return res.status(201).json({ success: true, data: record });
  } catch (error) {
    return logError(
      "TelegramSupportCreate",
      error,
      res,
      "Unable to create Telegram support.",
    );
  }
};

// Update one Telegram support contact.
const updateTelegramSupport = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id)
      return res
        .status(400)
        .json({ success: false, message: "id must be a positive integer." });
    const { values, error } = parsePayload(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    const record = await TelegramSupport.findByPk(id);
    if (!record)
      return res
        .status(404)
        .json({
          success: false,
          message: "Telegram support record not found.",
        });
    await record.update(values);
    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    return logError(
      "TelegramSupportUpdate",
      error,
      res,
      "Unable to update Telegram support.",
    );
  }
};

// Delete one Telegram support contact.
const deleteTelegramSupport = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id)
      return res
        .status(400)
        .json({ success: false, message: "id must be a positive integer." });
    const record = await TelegramSupport.findByPk(id);
    if (!record)
      return res
        .status(404)
        .json({
          success: false,
          message: "Telegram support record not found.",
        });
    await record.destroy();
    return res
      .status(200)
      .json({ success: true, message: "Telegram support deleted." });
  } catch (error) {
    return logError(
      "TelegramSupportDelete",
      error,
      res,
      "Unable to delete Telegram support.",
    );
  }
};

// Export public and staff handlers for the route module.
module.exports = {
  getPublicTelegramSupport,
  getTelegramSupport,
  createTelegramSupport,
  updateTelegramSupport,
  deleteTelegramSupport,
};
