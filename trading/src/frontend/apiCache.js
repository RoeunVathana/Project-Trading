const DEFAULT_TTL = 30_000;
const MAX_CACHE_ENTRIES = 50;

const responseCache = new Map();
const inFlightRequests = new Map();

/**
 * Share short-lived public GET requests between pages. This keeps a product
 * list, detail page, and download page from downloading the same JSON again
 * when a visitor moves through the catalog.
 */
export const fetchCachedJson = async (
  url,
  { ttl = DEFAULT_TTL, force = false, timeoutMs = 15_000 } = {},
) => {
  const cacheKey = String(url);
  const now = Date.now();
  const cached = responseCache.get(cacheKey);

  if (!force && cached && now - cached.createdAt < ttl) {
    return cached.data;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const request = fetch(cacheKey, {
    ...(force ? { cache: "no-store" } : {}),
    signal: controller.signal,
  })
    .then(async (response) => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || `Request failed (${response.status}).`);
      }
      responseCache.set(cacheKey, { createdAt: Date.now(), data: result });
      while (responseCache.size > MAX_CACHE_ENTRIES) {
        const oldestKey = [...responseCache.entries()]
          .reduce((oldest, entry) => entry[1].createdAt < oldest[1].createdAt ? entry : oldest)[0];
        responseCache.delete(oldestKey);
      }
      return result;
    })
    .catch((error) => {
      if (error?.name === "AbortError") {
        throw new Error("The request timed out. Please try again.", { cause: error });
      }
      throw error;
    })
    .finally(() => {
      window.clearTimeout(timeoutId);
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, request);
  return request;
};

export const clearCachedJson = (urlPrefix = "") => {
  for (const key of responseCache.keys()) {
    if (!urlPrefix || key.startsWith(urlPrefix)) responseCache.delete(key);
  }
};
