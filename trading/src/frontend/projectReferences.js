// Reuse the shared backend URL definition.
import { API_BASE_URL } from "../dashboard/dashboardApi";
// Reuse the public JSON cache helper.
import { fetchCachedJson } from "./apiCache";

// Read the Vite base path for static frontend assets.
const PUBLIC_BASE_URL = import.meta.env.BASE_URL;

// Load public project references for one supported division.
export const loadProjectReferences = async (division, options = {}) => {
  // Normalize the requested division.
  const normalizedDivision = String(division || "").trim().toLowerCase();
  // Reject unsupported division names before making a request.
  if (!["chint", "huawei"].includes(normalizedDivision)) {
    throw new Error("Project division must be chint or huawei.");
  }

  // Request the matching public reference endpoint.
  const result = await fetchCachedJson(
    `${API_BASE_URL}/api/${normalizedDivision}-project-references`,
    options,
  );
  // Always return an array to simplify page rendering.
  return Array.isArray(result.data) ? result.data : [];
};

// Convert a stored reference image value into a browser URL.
export const referenceImageUrl = (source) => {
  // Return an empty URL when no image exists.
  if (!source) return "";
  // Preserve external HTTP(S) images.
  if (/^https?:\/\//i.test(source)) return source;
  // Prefix backend media paths with the backend URL.
  if (source.startsWith("/")) return `${API_BASE_URL}${source}`;
  // Resolve relative names inside the frontend public asset folder.
  const assetPath = source.includes("/") ? source : `moreAccssories/${source}`;
  // Encode each path segment so spaces and special characters work correctly.
  return `${PUBLIC_BASE_URL}${assetPath.split("/").map(encodeURIComponent).join("/")}`;
};

// Convert stored project specification data into label/value pairs.
export const parseReferenceSpecs = (value) => {
  // Already structured arrays can be normalized directly.
  if (Array.isArray(value)) {
    return value
      .filter((item) => Array.isArray(item) && item.length >= 2)
      .map(([label, content]) => [String(label), String(content)]);
  }

  // Empty or non-string values have no specifications.
  if (typeof value !== "string" || !value.trim()) return [];

  try {
    // Try to parse JSON arrays first.
    const parsed = JSON.parse(value);
    // Recursively normalize a valid parsed array.
    if (Array.isArray(parsed)) return parseReferenceSpecs(parsed);
  } catch {
    // Dashboard text uses one "Label: Value" pair per line.
  }

  // Otherwise parse one Label: Value entry per line.
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      // Find the first colon separating label from value.
      const separator = line.indexOf(":");
      // Keep a line without a colon as a label with an empty value.
      if (separator < 0) return [line, ""];
      // Split the line into trimmed label and content parts.
      return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
    });
};

