// Reuse the configured backend URL for uploaded file links.
import { API_BASE_URL } from "./dashboardApi";

// Resolve bundled frontend assets relative to the deployed base path.
const PUBLIC_BASE_URL = import.meta.env.BASE_URL;
// Prefixes that identify assets served by the frontend instead of the API.
const FRONTEND_ASSET_PREFIXES = [
  "moreAccssories/",
  "images/",
  "logoCusytomerCHINT/",
  "logoCustomerHauwei/",
];

// Create form state from a resource definition and optional existing record.
export const defaultForm = (config, record) => {
  // Initialize every configured field so controlled inputs have stable values.
  const values = {};
  config.fields.forEach((field) => {
    if (field.type === "file") values[field.name] = null;
    else if (field.type === "permissions") values[field.name] = Array.isArray(record?.[field.name]) ? record[field.name] : [];
    else if (field.type === "boolean") values[field.name] = record?.[field.name] ?? field.defaultValue ?? false;
    else if (field.type === "date") values[field.name] = record?.[field.name] ? String(record[field.name]).slice(0, 10) : "";
    else if (field.format === "json-array") values[field.name] = Array.isArray(record?.[field.name]) ? JSON.stringify(record[field.name], null, 2) : String(record?.[field.name] ?? field.defaultValue ?? "");
    else if (field.format === "url-list") values[field.name] = Array.isArray(record?.[field.name]) ? record[field.name].join("\n") : String(record?.[field.name] ?? field.defaultValue ?? "");
    else values[field.name] = String(record?.[field.name] ?? field.defaultValue ?? ((field.name === "sortOrder" || field.name === "displayOrder") ? 0 : ""));
    if (field.clearField) values[field.clearField] = false;
  });
  return values;
};

// Choose a readable title for dialogs, tables, and accessibility labels.
export const recordTitle = (resource, record) => {
  if (resource === "machines") return record.name || record.model;
  if (resource === "categories") return record.name;
  if (resource === "gallery") return `Gallery image #${record.id}`;
  if (resource === "specs") return record.label || record.value || record.specName || `Specification #${record.id}`;
  if (resource === "pdfs") return record.fileName || `PDF #${record.id}`;
  if (resource === "huawei") return record.productName || record.modelCode || `Huawei product #${record.id}`;
  if (resource === "huaweiCategories") return record.name || `Huawei category #${record.id}`;
  if (resource === "huaweiImages") return record.altText || `Huawei image #${record.id}`;
  if (resource === "huaweiPdfs") return record.title || record.originalFileName || `Huawei PDF #${record.id}`;
  if (resource === "chintReferences" || resource === "huaweiReferences") return record.title || record.referenceCode || `Project #${record.id}`;
  if (resource === "distributionPartners") return record.name || record.partnerCode || `Province project #${record.id}`;
  if (resource === "telegram") return record.label || `Telegram support #${record.id}`;
  if (resource === "inquiries") return record.name || record.email || `Technical inquiry #${record.id}`;
  if (resource === "users") return displayAccountName(record, `User #${record.id}`);
  return `Record #${record.id}`;
};

// Prefer a display name while removing an email domain when needed.
export const displayAccountName = (account, fallback = "User") => {
  const value = account?.name || account?.username || account?.email || fallback;
  const name = String(value).split("@")[0].trim();
  return name || fallback;
};

// Convert byte counts into a short human-readable label.
export const bytesLabel = (bytes) => {
  if (!Number.isFinite(Number(bytes))) return "—";
  const size = Number(bytes);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

// Convert API paths, frontend assets, and absolute URLs into usable links.
export const publicFileUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;

  const normalizedPath = String(path).replace(/^\/+/, "");
  if (FRONTEND_ASSET_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix))) {
    const encodedPath = normalizedPath.split("/").map(encodeURIComponent).join("/");
    return `${PUBLIC_BASE_URL}${encodedPath}`;
  }

  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};
