// Import generic Huawei-category CRUD handlers.
const controller = require("../controller/HuaweiCategory.controller");
// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;

// Register Huawei-category endpoints.
const HuaweiCategoryRoute = (app) => {
  // Public Huawei category list endpoint.
  app.get("/api/huawei-categories", controller.getAll);
  // Public Huawei category detail endpoint.
  app.get("/api/huawei-categories/:id", controller.getById);
  // Protected category creation endpoint.
  app.post("/api/huawei-categories", Authorization, requirePermission("huaweiCategories", "create"), controller.create);
  // Protected full category update endpoint.
  app.put("/api/huawei-categories/:id", Authorization, requirePermission("huaweiCategories", "update"), controller.update);
  // Protected partial category update endpoint.
  app.patch("/api/huawei-categories/:id", Authorization, requirePermission("huaweiCategories", "update"), controller.update);
  // Protected category deletion endpoint.
  app.delete("/api/huawei-categories/:id", Authorization, requirePermission("huaweiCategories", "delete"), controller.remove);
};

// Export the route-registration function.
module.exports = HuaweiCategoryRoute;
