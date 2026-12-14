// Import inquiry handlers.
const controller = require("../controller/Inquiry.controller");
// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;
// Import the rate limiter factory.
const { createRateLimiter } = require("../middlewares/RateLimit");

// Limit public inquiry submissions to ten per IP in fifteen minutes.
const inquiryRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many inquiries submitted. Please try again later.",
});

// Register inquiry endpoints.
const InquiryRoute = (app) => {
  // Protected dashboard list endpoint.
  app.get("/api/inquiries/manage", Authorization, requirePermission("inquiries", "view"), controller.getInquiries);
  // Public inquiry submission endpoint with rate limiting.
  app.post("/api/inquiries", inquiryRateLimit, controller.createInquiry);
  // Protected full inquiry update endpoint.
  app.put("/api/inquiries/:id", Authorization, requirePermission("inquiries", "update"), controller.updateInquiry);
  // Protected partial inquiry update endpoint.
  app.patch("/api/inquiries/:id", Authorization, requirePermission("inquiries", "update"), controller.updateInquiry);
  // Protected inquiry deletion endpoint.
  app.delete("/api/inquiries/:id", Authorization, requirePermission("inquiries", "delete"), controller.deleteInquiry);
};

// Export the route-registration function.
module.exports = InquiryRoute;
