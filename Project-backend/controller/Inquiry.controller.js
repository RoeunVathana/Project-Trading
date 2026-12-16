// Load the inquiry database model.
const { Inquiry } = require("../models");
// Send database failures through the shared API error logger.
const { logError } = require("../middlewares/LogError");

// Keep inquiry types in one allow-list for public and dashboard validation.
const INQUIRY_TYPES = new Set(["feasibility", "spares", "support"]);
// Keep workflow statuses in one allow-list for staff updates.
const INQUIRY_STATUSES = new Set(["new", "in_progress", "resolved", "closed"]);

// Convert a route parameter into a positive integer database ID.
const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Validate and trim one text field while applying required and length rules.
const textField = (body, field, { required = false, max = 255 } = {}) => {
  if (!Object.prototype.hasOwnProperty.call(body, field)) {
    return required ? { error: `${field} is required.` } : { missing: true };
  }
  const value = body[field];
  if (value === null || value === undefined || (typeof value === "string" && !value.trim())) {
    return required ? { error: `${field} is required.` } : { value: null };
  }
  if (typeof value !== "string") return { error: `${field} must be a string.` };
  const trimmed = value.trim();
  if (trimmed.length > max) return { error: `${field} cannot exceed ${max} characters.` };
  return { value: trimmed };
};

// Convert a request body into a safe, normalized inquiry payload.
const parsePayload = (body, { requireFields = false, allowStatus = false } = {}) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  // Build only fields supported by this endpoint.
  const values = {};
  const typeResult = textField(body, "inquiryType", { required: requireFields, max: 32 });
  if (typeResult.error) return typeResult;
  if (!typeResult.missing) {
    if (!INQUIRY_TYPES.has(typeResult.value)) return { error: "inquiryType is not supported." };
    values.inquiryType = typeResult.value;
  }

  const nameResult = textField(body, "name", { required: requireFields, max: 120 });
  if (nameResult.error) return nameResult;
  if (!nameResult.missing) values.name = nameResult.value;

  if (Object.prototype.hasOwnProperty.call(body, "email")) {
    if (typeof body.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return { error: "email must be a valid email address." };
    }
    const email = body.email.trim().toLowerCase();
    if (email.length > 254) return { error: "email cannot exceed 254 characters." };
    values.email = email;
  } else if (requireFields) {
    return { error: "email is required." };
  }

  const phoneResult = textField(body, "phone", { max: 32 });
  if (phoneResult.error) return phoneResult;
  if (!phoneResult.missing) values.phone = phoneResult.value;

  const seriesResult = textField(body, "machineSeries", { max: 160 });
  if (seriesResult.error) return seriesResult;
  if (!seriesResult.missing) values.machineSeries = seriesResult.value;

  const organizationResult = textField(body, "organization", { max: 160 });
  if (organizationResult.error) return organizationResult;
  if (!organizationResult.missing) values.organization = organizationResult.value;

  const descriptionResult = textField(body, "description", { required: requireFields, max: 5000 });
  if (descriptionResult.error) return descriptionResult;
  if (!descriptionResult.missing) values.description = descriptionResult.value;

  if (allowStatus && Object.prototype.hasOwnProperty.call(body, "status")) {
    if (typeof body.status !== "string" || !INQUIRY_STATUSES.has(body.status.trim().toLowerCase())) {
      return { error: "status is not supported." };
    }
    values.status = body.status.trim().toLowerCase();
  }

  if (!Object.keys(values).length) return { error: "Provide at least one supported inquiry field." };
  return { values };
};

// getInquiries loads or reads the data required by the next process step.
const getInquiries = async (_req, res) => {
  try {
    const inquiries = await Inquiry.findAll({ order: [["createdAt", "DESC"], ["id", "DESC"]] });
    return res.status(200).json({ success: true, data: inquiries });
  } catch (error) {
    return logError("InquiryList", error, res, "Unable to retrieve inquiries.");
  }
};

// createInquiry handles the related request, database action, or validation state.
const createInquiry = async (req, res) => {
  try {
    const { values, error } = parsePayload(req.body, { requireFields: true, allowStatus: Boolean(req.user) });
    if (error) return res.status(400).json({ success: false, message: error });
    const inquiry = await Inquiry.create({ ...values, status: values.status || "new" });
    return res.status(201).json({ success: true, data: inquiry });
  } catch (error) {
    return logError("InquiryCreate", error, res, "Unable to submit the inquiry.");
  }
};

// updateInquiry handles the related request, database action, or validation state.
const updateInquiry = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "id must be a positive integer." });
    const { values, error } = parsePayload(req.body, { allowStatus: true });
    if (error) return res.status(400).json({ success: false, message: error });
    const inquiry = await Inquiry.findByPk(id);
    if (!inquiry) return res.status(404).json({ success: false, message: "Inquiry not found." });
    await inquiry.update(values);
    return res.status(200).json({ success: true, data: inquiry });
  } catch (error) {
    return logError("InquiryUpdate", error, res, "Unable to update the inquiry.");
  }
};

// deleteInquiry handles the related request, database action, or validation state.
const deleteInquiry = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "id must be a positive integer." });
    const inquiry = await Inquiry.findByPk(id);
    if (!inquiry) return res.status(404).json({ success: false, message: "Inquiry not found." });
    await inquiry.destroy();
    return res.status(200).json({ success: true, message: "Inquiry deleted." });
  } catch (error) {
    return logError("InquiryDelete", error, res, "Unable to delete the inquiry.");
  }
};

module.exports = { getInquiries, createInquiry, updateInquiry, deleteInquiry };
