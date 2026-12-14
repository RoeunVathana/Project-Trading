// Keep public API responses for thirty seconds by default.
const DEFAULT_TTL = 30_000;
// Prevent the in-memory cache from growing without a limit.
const MAX_CACHE_ENTRIES = 50;

// Store completed responses by URL.
const responseCache = new Map();
// Store requests that are currently in progress by URL.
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
  // Use the URL as the cache and request identity.
  const cacheKey = String(url);
  // Capture the current time once for cache checks.
  const now = Date.now();
  // Read a previously completed response.
  const cached = responseCache.get(cacheKey);

  // Return a fresh cached response unless the caller forces a reload.
  if (!force && cached && now - cached.createdAt < ttl) {
    return cached.data;
  }

  // Share the same promise when another component is already requesting this URL.
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  // Create a controller so the request can be cancelled after a timeout.
  const controller = new AbortController();
  // Schedule the request timeout.
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  // Start the network request.
  const request = fetch(cacheKey, {
    ...(force ? { cache: "no-store" } : {}),
    signal: controller.signal,
  })
    .then(async (response) => {
      // Parse JSON while tolerating an empty or invalid response body.
      const result = await response.json().catch(() => ({}));
      // Convert HTTP errors into JavaScript exceptions.
      if (!response.ok) {
        throw new Error(result.message || `Request failed (${response.status}).`);
      }
      // Save successful responses with their creation time.
      responseCache.set(cacheKey, { createdAt: Date.now(), data: result });
      // Remove the oldest entries when the cache is too large.
      while (responseCache.size > MAX_CACHE_ENTRIES) {
        const oldestKey = [...responseCache.entries()]
          .reduce((oldest, entry) => entry[1].createdAt < oldest[1].createdAt ? entry : oldest)[0];
        responseCache.delete(oldestKey);
      }
      // Return the parsed API result to the caller.
      return result;
    })
    .catch((error) => {
      // Replace AbortController's technical error with a user-friendly timeout message.
      if (error?.name === "AbortError") {
        throw new Error("The request timed out. Please try again.", { cause: error });
      }
      // Preserve all other request errors.
      throw error;
    })
    .finally(() => {
      // Always clear the timeout after the request finishes.
      window.clearTimeout(timeoutId);
      // Allow a future request for this URL after completion.
      inFlightRequests.delete(cacheKey);
    });

  // Register the in-flight promise before returning it.
  inFlightRequests.set(cacheKey, request);
  // Return the request promise to the component.
  return request;
};

// Remove cached responses whose URLs match a prefix.
export const clearCachedJson = (urlPrefix = "") => {
  // Check every cached URL.
  for (const key of responseCache.keys()) {
    // Delete every entry when no prefix is supplied, otherwise delete matching URLs.
    if (!urlPrefix || key.startsWith(urlPrefix)) responseCache.delete(key);
  }
};
