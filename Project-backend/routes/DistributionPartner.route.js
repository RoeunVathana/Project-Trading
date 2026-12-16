// Load public and protected distribution-partner handlers.
const controller = require("../controller/DistributionPartner.controller");
// Use the shared authentication and permission middleware for writes.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;
// Reuse the standard single-image upload used by project-reference records.
const { uploadDistributionPartnerMedia } = require("../utils/Upload");

// Register list, detail, and admin CRUD endpoints for province projects.
const DistributionPartnerRoute = (app) => {
  // Public list endpoint supports provinceSlug, status, page, and limit filters.
  app.get("/api/distribution-partners", controller.getAll);

  // Protected management list endpoint can include unpublished records.
  app.get(
    "/api/distribution-partners/manage",
    Authorization,
    requirePermission("distributionpartners", "view"),
    controller.getAll,
  );
  // Protected management detail endpoint can read one unpublished record.
  app.get(
    "/api/distribution-partners/manage/:id",
    Authorization,
    requirePermission("distributionpartners", "view"),
    controller.getById,
  );
  // Public project-detail endpoint returns only published records.
  // Keep it after /manage routes so the literal "manage" path is not parsed as an ID.
  app.get("/api/distribution-partners/:id", controller.getById);
  // Protected create endpoint accepts the main project image as multipart data.
  app.post(
    "/api/distribution-partners",
    Authorization,
    requirePermission("distributionpartners", "create"),
    uploadDistributionPartnerMedia,
    controller.create,
  );
  // Protected full update endpoint supports replacing the main image.
  app.put(
    "/api/distribution-partners/:id",
    Authorization,
    requirePermission("distributionpartners", "update"),
    uploadDistributionPartnerMedia,
    controller.update,
  );
  // Protected partial update endpoint supports editing only changed fields.
  app.patch(
    "/api/distribution-partners/:id",
    Authorization,
    requirePermission("distributionpartners", "update"),
    uploadDistributionPartnerMedia,
    controller.update,
  );
  // Protected delete endpoint removes the record and stored main image.
  app.delete(
    "/api/distribution-partners/:id",
    Authorization,
    requirePermission("distributionpartners", "delete"),
    controller.remove,
  );
};

// Export the route registration function for index.js.
module.exports = DistributionPartnerRoute;
