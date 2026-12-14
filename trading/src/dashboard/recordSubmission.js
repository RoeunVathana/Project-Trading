import { requestApi } from "./dashboardApi";

/** Build the API fields and collect selected files from a dashboard form. */
export const buildRecordSubmission = ({ config, form, resource, record, canManageUsers }) => {
  const payload = {};
  const fileUploads = [];

  config.fields.forEach((field) => {
    const isRestrictedUserField = resource === "users"
      && !canManageUsers
      && ["role", "permissions"].includes(field.name);

    if (isRestrictedUserField) return;

    const value = form[field.name];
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

    if (value === "" || value === undefined || value === null) return;

    const normalizedValue = field.normalize === "lowercase" && typeof value === "string"
      ? value.toLowerCase()
      : value;

    if (field.type === "number") {
      payload[field.name] = Number(normalizedValue);
    } else if (field.type === "permissions") {
      payload[field.name] = JSON.stringify(normalizedValue);
    } else {
      payload[field.name] = normalizedValue;
    }
  });

  // These database fields are generated automatically instead of being edited in the form.
  if (resource === "huaweiCategories" && form.name) {
    payload.slug = toCategorySlug(form.name);
  }

  if (resource === "huawei") {
    payload.slug = record?.slug || toCategorySlug(form.modelCode || form.productName);
    payload.status = record?.status || "PUBLISHED";
  }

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

const toCategorySlug = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/&/g, "and")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "") || "category";

const createFormData = (payload, fileUploads = []) => {
  const body = new FormData();

  Object.entries(payload).forEach(([name, value]) => body.append(name, value));
  fileUploads.forEach(({ key, file }) => body.append(key, file));

  return body;
};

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
}) => {
  const isBatchUpload = isCreate
    && fileUploads.length > 1
    && fileUploads.every(({ field }) => field.multiple);

  if (isBatchUpload) {
    return fileUploads.map(({ key, file }, index) => {
      const batchPayload = createBatchPayload(payload, resource, file, index);
      const body = createFormData(batchPayload, [{ key, file }]);

      return requestApi(endpoint, { method, body, token });
    });
  }

  const body = fileUploads.length ? createFormData(payload, fileUploads) : payload;
  return [requestApi(endpoint, { method, body, token })];
};
