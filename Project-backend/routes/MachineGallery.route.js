// Import generic gallery CRUD handlers.
const {
  getAll,
  getById,
  create,
  update,
  remove,
} = require("../controller/MachineGallery.controller");
// Import image upload validation and storage middleware.
const { uploadImage } = require("../utils/Upload");
// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;

// Register machine-gallery endpoints.
const MachineGalleryRoute = (app) => {
  // Public gallery list endpoint.
  app.get("/api/machine-galleries", getAll);
  // Public gallery detail endpoint.
  app.get("/api/machine-galleries/:id", getById);
  // Protected gallery creation endpoint with image upload.
  app.post("/api/machine-galleries", Authorization, requirePermission("gallery", "create"), uploadImage, create);
  // Protected gallery replacement endpoint.
  app.put("/api/machine-galleries/:id", Authorization, requirePermission("gallery", "update"), uploadImage, update);
  // Protected gallery partial update endpoint.
  app.patch("/api/machine-galleries/:id", Authorization, requirePermission("gallery", "update"), uploadImage, update);
  // Protected gallery deletion endpoint.
  app.delete("/api/machine-galleries/:id", Authorization, requirePermission("gallery", "delete"), remove);
};

// Export the route-registration function.
module.exports = MachineGalleryRoute;
