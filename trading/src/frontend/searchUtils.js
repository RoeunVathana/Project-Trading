// Convert user text into a predictable searchable form.
export const normalizeSearchText = (value) => String(value || "")
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

// Match already-normalized text without repeating normalization work.
export const searchMatchesNormalized = (normalizedText, normalizedQuery) => {
  if (!normalizedQuery) return true;

  return normalizedQuery.split(/\s+/).every((word) => normalizedText.includes(word));
};

// Normalize both inputs before checking whether every query word is present.
export const searchMatches = (text, query) => searchMatchesNormalized(
  normalizeSearchText(text),
  normalizeSearchText(query),
);
