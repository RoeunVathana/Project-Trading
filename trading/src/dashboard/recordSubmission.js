// Reuse the authenticated API request helper for record saves.
import { requestApi } from "./dashboardApi";

/** Build the API fields and collect selected files from a dashboard form. */
export const buildRecordSubmission = ({ config, form, resource, record, canManageUsers }) => {
  // Separate normal fields from files because multipart requests need special handling.
  const payload = {};
  const fileUploads = [];

  // Convert each configured form field into the API's expected representation.
  config.fields.forEach((field) => {
    const isRestrictedUserField = resource === "users"
      && !canManageUsers
      && ["role", "permissions"].includes(field.name);

    if (isRestrictedUserField) return;

    const value = form[field.name];
    // Collect selected files and any clear-file command.
    if (field.type === "file") {
      const selectedFiles = Array.isArray(value) ? value : value ? [value] : [];
      selectedFiles.forEach((file) => {
        fileUploads.push({ key: field.apiField, file, field });
      });

      if (field.clearField && form[field.clearField]) {
        payload[field.clearField] = "true";
      }
      return;
    }

    // Send an empty URL list as [] so an editor can intentionally clear old gallery URLs.
    if (value === undefined || value === null) return;
    if (value === "" && field.format !== "url-list") return;

    const normalizedValue = field.normalize === "lowercase" && typeof value === "string"
      ? value.toLowerCase()
      : value;

    // Convert numeric and permission fields before sending them.
    if (field.type === "number") {
      payload[field.name] = Number(normalizedValue);
    } else if (field.type === "permissions") {
      payload[field.name] = JSON.stringify(normalizedValue);
    } else if (field.format === "json-array") {
      // Let the backend validate and parse the JSON array entered by the dashboard user.
      payload[field.name] = normalizedValue;
    } else if (field.format === "url-list") {
      // Convert the friendly one-URL-per-line editor into the backend JSON array.
      payload[field.name] = JSON.stringify(String(normalizedValue).split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean));
    } else {
      payload[field.name] = normalizedValue;
    }
  });

  // These database fields are generated automatically instead of being edited in the form.
  // Generate internal Huawei category/product fields from user-facing values.
  if (resource === "huaweiCategories" && form.name) {
    payload.slug = toCategorySlug(form.name);
  }

  if (resource === "huawei") {
    payload.slug = record?.slug || toCategorySlug(form.modelCode || form.productName);
    payload.status = record?.status || "PUBLISHED";
  }

  // Derive the route-safe province slug from the selected province name.
  if (resource === "distributionPartners" && form.provinceName) {
    payload.provinceSlug = toCategorySlug(form.provinceName);
  }

  // Return the normalized fields and files to the dashboard request builder.
  return { payload, fileUploads };
};

/** Return the first required field that is missing when creating a record. */
export const findMissingRequiredField = (fields, form) => fields.find((field) => {
  if (field.type === "file") {
    return field.requiredOnCreate && !form[field.name];
  }

  const isRequired = field.required || field.requiredOnCreate;
  return isRequired && !String(form[field.name] || "").trim();
});

// Convert a category/product name into a URL-safe slug.
const toCategorySlug = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/&/g, "and")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "") || "category";

// Create multipart form data when a record includes uploaded files.
const createFormData = (payload, fileUploads = []) => {
  const body = new FormData();

  Object.entries(payload).forEach(([name, value]) => body.append(name, value));
  fileUploads.forEach(({ key, file }) => body.append(key, file));

  return body;
};

// Adjust ordering and titles for one file in a multi-file submission.
const createBatchPayload = (payload, resource, file, index) => {
  const batchPayload = { ...payload };

  if (resource === "gallery" && batchPayload.sortOrder !== undefined) {
    batchPayload.sortOrder = Number(batchPayload.sortOrder || 0) + index;
  }

  if (resource === "huaweiImages") {
    if (batchPayload.displayOrder !== undefined) {
      batchPayload.displayOrder = Number(batchPayload.displayOrder || 0) + index;
    }
    if (index > 0 && batchPayload.isPrimary === "true") {
      batchPayload.isPrimary = "false";
    }
  }

  if (resource === "huaweiPdfs" && typeof batchPayload.title === "string") {
    const fileTitle = file.name.replace(/\.pdf$/i, "").trim();
    batchPayload.title = `${batchPayload.title.trim()} · ${fileTitle}`;
  }

  return batchPayload;
};

/** Create one API request per file for multi-file fields; otherwise send one request. */
export const createRecordRequests = ({
  endpoint,
  method,
  payload,
  fileUploads,
  resource,
  token,
  isCreate,
  batchUploads = true,
}) => {
  // Batch only when every selected field explicitly supports multiple files.
  const isBatchUpload = isCreate
    && batchUploads
    && fileUploads.length > 1
    && fileUploads.every(({ field }) => field.multiple);

  if (isBatchUpload) {
    // Send one request per file while preserving display order.
    return fileUploads.map(({ key, file }, index) => {
      const batchPayload = createBatchPayload(payload, resource, file, index);
      const body = createFormData(batchPayload, [{ key, file }]);

      return requestApi(endpoint, { method, body, token });
    });
  }

  // Use multipart data for files and JSON for normal records.
  const body = fileUploads.length ? createFormData(payload, fileUploads) : payload;
  return [requestApi(endpoint, { method, body, token })];
};
