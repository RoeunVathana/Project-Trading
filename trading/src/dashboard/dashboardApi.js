// Read and normalize the public backend URL.
export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000")
  .replace(/\/$/, "");
// Use session storage for the dashboard access token.
export const TOKEN_KEY = "efs-dashboard-token";

// Read the current dashboard token without crashing when storage is blocked.
export const savedToken = () => {
  try {
    // Return an empty string when no token has been stored.
    return window.sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    // Treat unavailable storage as an unauthenticated session.
    return "";
  }
};

// Send one request to the backend API.
export const requestApi = async (
  path,
  { method = "GET", body, token = "", signal, timeoutMs = 15_000 } = {},
) => {
  // Start with no headers so FormData can set its own content type.
  const headers = {};
  // Add JWT authentication when a token exists.
  if (token) headers.Authorization = `Bearer ${token}`;

  // Create a request-specific cancellation controller.
  const controller = new AbortController();
  // Track whether this controller was cancelled by the timeout.
  let timedOut = false;
  // Stop requests that exceed the configured timeout.
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  // Forward external cancellation to this request.
  const abortRequest = () => controller.abort();
  // Cancel immediately when the caller's signal is already aborted.
  if (signal?.aborted) controller.abort();
  // Otherwise listen for later cancellation.
  else signal?.addEventListener("abort", abortRequest, { once: true });

  // Build the fetch options.
  const options = { method, headers, signal: controller.signal };
  // FormData must be passed directly so the browser adds its multipart boundary.
  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== undefined) {
    // Encode normal request bodies as JSON.
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  try {
    // Send the request to the configured backend.
    const response = await fetch(`${API_BASE_URL}${path}`, options);
    // Parse JSON while allowing an empty response body.
    const result = await response.json().catch(() => ({}));
    // Convert HTTP and API-level failures into errors.
    if (!response.ok || result.success === false) {
      throw new Error(result.message || `Request failed (${response.status}).`);
    }
    // Return the successful API response.
    return result;
  } catch (error) {
    // Use a clear message when the timeout caused the failure.
    if (timedOut) throw new Error("The request timed out. Please try again.", { cause: error });
    // Preserve other request failures.
    throw error;
  } finally {
    // Always clear the timeout and external signal listener.
    window.clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abortRequest);
  }
};

// Load every machine page, using small concurrent batches.
export const fetchAllMachines = async (token, { signal } = {}) => {
  // Start with page one to learn the total page count.
  const firstPageResponse = await requestApi("/api/machines?page=1", { token, signal });
  // Copy the first page into a new result array.
  const machines = [...(firstPageResponse.data || [])];
  // Read the total number of pages returned by the backend.
  const totalPages = firstPageResponse.pagination?.totalPages || 1;

  // Return immediately when all machines fit on the first page.
  if (totalPages <= 1) return machines;

  // Four parallel requests balance speed and server load.
  const pageBatchSize = 4;
  // Process the remaining pages in batches.
  for (let pageStart = 2; pageStart <= totalPages; pageStart += pageBatchSize) {
    // Request up to four pages at the same time.
    const pageBatch = await Promise.all(
      Array.from(
        { length: Math.min(pageBatchSize, totalPages - pageStart + 1) },
        (_, index) => requestApi(`/api/machines?page=${pageStart + index}`, { token, signal }),
      ),
    );
    // Append every returned page to the result array.
    pageBatch.forEach((result) => machines.push(...(result.data || [])));
  }

  // Return the complete machine list.
  return machines;
};
