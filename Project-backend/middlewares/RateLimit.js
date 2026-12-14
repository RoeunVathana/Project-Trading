// Create a small in-memory rate-limiting middleware.
const createRateLimiter = ({ windowMs, max, message }) => {
  // Store request counters by client IP address.
  const clients = new Map();
  // Periodically remove expired client counters.
  const cleanup = setInterval(() => {
    // Calculate the oldest timestamp still inside the current window.
    const cutoff = Date.now() - windowMs;
    // Remove counters that are older than the window.
    clients.forEach((entry, key) => {
      if (entry.startedAt <= cutoff) clients.delete(key);
    });
  }, Math.min(windowMs, 60_000));

  // Do not keep the Node.js process alive only for this cleanup timer.
  cleanup.unref?.();

  // Return the actual Express middleware function.
  return (req, res, next) => {
    // Capture the current time for this request.
    const now = Date.now();
    // Prefer Express's IP and fall back to the socket address.
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    // Read the current counter for this client.
    const current = clients.get(key);
    // Start a new window when no counter exists or the old window expired.
    const entry = !current || now - current.startedAt >= windowMs
      ? { startedAt: now, count: 0 }
      : current;

    // Count the current request.
    entry.count += 1;
    // Save the updated counter.
    clients.set(key, entry);
    // Tell the client about the configured request limit.
    res.set("RateLimit-Limit", String(max));
    // Tell the client how many requests remain.
    res.set("RateLimit-Remaining", String(Math.max(0, max - entry.count)));
    // Tell the client how many seconds remain in the window.
    res.set("RateLimit-Reset", String(Math.max(0, Math.ceil((entry.startedAt + windowMs - now) / 1000))));

    // Reject the request after the configured maximum is exceeded.
    if (entry.count > max) {
      // Calculate a useful retry delay for the client.
      const retryAfter = Math.max(1, Math.ceil((entry.startedAt + windowMs - now) / 1000));
      // Send the retry delay header.
      res.set("Retry-After", String(retryAfter));
      // Return a standard Too Many Requests response.
      return res.status(429).json({
        success: false,
        message: message || "Too many requests. Please try again later.",
      });
    }

    // Continue to the next route middleware when the request is allowed.
    return next();
  };
};

// Export the middleware factory for login, registration, and public APIs.
module.exports = { createRateLimiter };
