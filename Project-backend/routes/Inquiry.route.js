const controller = require("../controller/Inquiry.controller");
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;
const { createRateLimiter } = require("../middlewares/RateLimit");

const inquiryRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many inquiries submitted. Please try again later.",
});

const InquiryRoute = (app) => {
  app.get("/api/inquiries/manage", Authorization, requirePermission("inquiries", "view"), controller.getInquiries);
  app.post("/api/inquiries", inquiryRateLimit, controller.createInquiry);
  app.put("/api/inquiries/:id", Authorization, requirePermission("inquiries", "update"), controller.updateInquiry);
  app.patch("/api/inquiries/:id", Authorization, requirePermission("inquiries", "update"), controller.updateInquiry);
  app.delete("/api/inquiries/:id", Authorization, requirePermission("inquiries", "delete"), controller.deleteInquiry);
};

module.exports = InquiryRoute;
