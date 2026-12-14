export const normalizeSearchText = (value) => String(value || "")
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

export const searchMatchesNormalized = (normalizedText, normalizedQuery) => {
  if (!normalizedQuery) return true;

  return normalizedQuery.split(/\s+/).every((word) => normalizedText.includes(word));
};

export const searchMatches = (text, query) => searchMatchesNormalized(
  normalizeSearchText(text),
  normalizeSearchText(query),
);
