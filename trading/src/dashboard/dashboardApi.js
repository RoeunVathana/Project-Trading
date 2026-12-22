// Use the local backend by default and allow production to set its own URL.
export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000")
  .replace(/\/$/, "");

export const TOKEN_KEY = "efs-dashboard-token";

// Read the dashboard token without failing when browser storage is unavailable.
export const savedToken = () => {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

// Send an authenticated API request with JSON, FormData, cancellation, and a timeout.
export const requestApi = async (
  path,
  { method = "GET", body, token = "", signal, timeoutMs = 15_000 } = {},
) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortRequest = () => controller.abort();

  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", abortRequest, { once: true });

  const options = { method, headers, signal: controller.signal };
  if (body instanceof FormData) {
    // Let the browser add the multipart boundary for file uploads.
    options.body = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success === false) {
      throw new Error(result.message || `Request failed (${response.status}).`);
    }
    return result;
  } catch (error) {
    if (timedOut) {
      throw new Error("The request timed out. Please try again.", { cause: error });
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abortRequest);
  }
};

// Fetch all machine pages in small parallel batches.
export const fetchAllMachines = async (token, { signal } = {}) => {
  const firstPageResponse = await requestApi("/api/machines?page=1", { token, signal });
  const machines = [...(firstPageResponse.data || [])];
  const totalPages = firstPageResponse.pagination?.totalPages || 1;
  const pageBatchSize = 4;

  for (let pageStart = 2; pageStart <= totalPages; pageStart += pageBatchSize) {
    const pageBatch = await Promise.all(
      Array.from(
        { length: Math.min(pageBatchSize, totalPages - pageStart + 1) },
        (_, index) => requestApi(`/api/machines?page=${pageStart + index}`, { token, signal }),
      ),
    );
    pageBatch.forEach((result) => machines.push(...(result.data || [])));
  }

  return machines;
};

// Fetch every province partner so the dashboard route picker can list them all.
export const fetchAllDistributionPartners = async (token, { signal } = {}) => {
  const firstPageResponse = await requestApi(
    "/api/distribution-partners/manage?page=1&limit=100",
    { token, signal },
  );
  const partners = [...(firstPageResponse.data || [])];
  const totalPages = firstPageResponse.pagination?.totalPages || 1;
  const pageBatchSize = 4;

  for (let pageStart = 2; pageStart <= totalPages; pageStart += pageBatchSize) {
    const pageBatch = await Promise.all(
      Array.from(
        { length: Math.min(pageBatchSize, totalPages - pageStart + 1) },
        (_, index) => requestApi(
          `/api/distribution-partners/manage?page=${pageStart + index}&limit=100`,
          { token, signal },
        ),
      ),
    );
    pageBatch.forEach((result) => partners.push(...(result.data || [])));
  }

  return partners;
};
