import { API_BASE_URL } from "../dashboard/dashboardApi";
import { fetchCachedJson } from "./apiCache";

const PUBLIC_BASE_URL = import.meta.env.BASE_URL;

export const loadProjectReferences = async (division, options = {}) => {
  const normalizedDivision = String(division || "").trim().toLowerCase();
  if (!["chint", "huawei"].includes(normalizedDivision)) {
    throw new Error("Project division must be chint or huawei.");
  }

  const result = await fetchCachedJson(
    `${API_BASE_URL}/api/${normalizedDivision}-project-references`,
    options,
  );
  return Array.isArray(result.data) ? result.data : [];
};

export const referenceImageUrl = (source) => {
  if (!source) return "";
  if (/^https?:\/\//i.test(source)) return source;
  if (source.startsWith("/")) return `${API_BASE_URL}${source}`;
  const assetPath = source.includes("/") ? source : `moreAccssories/${source}`;
  return `${PUBLIC_BASE_URL}${assetPath.split("/").map(encodeURIComponent).join("/")}`;
};

export const parseReferenceSpecs = (value) => {
  if (Array.isArray(value)) {
    return value
      .filter((item) => Array.isArray(item) && item.length >= 2)
      .map(([label, content]) => [String(label), String(content)]);
  }

  if (typeof value !== "string" || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parseReferenceSpecs(parsed);
  } catch {
    // Dashboard text uses one "Label: Value" pair per line.
  }

  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf(":");
      if (separator < 0) return [line, ""];
      return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
    });
};

