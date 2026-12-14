// Import Huawei product CRUD handlers.
const controller = require("../controller/Huawei.controller");
// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;
// Import base-product image upload middleware.
const { uploadImage } = require("../utils/Upload");

// Register Huawei product endpoints.
const HuaweiRoute = (app) => {
  // Public Huawei product list endpoint.
  app.get("/api/huawei", controller.getAll);
  // Public Huawei product detail or category-slug endpoint.
  app.get("/api/huawei/:id", controller.getById);
  // Protected Huawei product creation endpoint.
  app.post("/api/huawei", Authorization, requirePermission("huawei", "create"), uploadImage, controller.create);
  // Protected full Huawei product update endpoint.
  app.put("/api/huawei/:id", Authorization, requirePermission("huawei", "update"), uploadImage, controller.update);
  // Protected partial Huawei product update endpoint.
  app.patch("/api/huawei/:id", Authorization, requirePermission("huawei", "update"), uploadImage, controller.update);
  // Protected Huawei product deletion endpoint.
  app.delete("/api/huawei/:id", Authorization, requirePermission("huawei", "delete"), controller.remove);
};

// Export the route-registration function.
module.exports = HuaweiRoute;
