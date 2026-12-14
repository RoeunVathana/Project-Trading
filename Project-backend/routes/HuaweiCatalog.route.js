// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;
// Import image and PDF upload middleware.
const controllers = require("../controller/HuaweiCatalog.controller");
const { uploadImage } = require("../utils/Upload");
const { uploadPdf } = require("../utils/PdfUpload");

// Register one standard CRUD route set for a catalog resource.
const register = (app, path, controller, compositePath = ":id", upload = null, permissionResource = path) => {
  // Register the public list endpoint.
  app.get(`/api/${path}`, controller.getAll);
  // Register the public detail endpoint.
  app.get(`/api/${path}/${compositePath}`, controller.getById);
  // Register protected creation and optional upload middleware.
  app.post(`/api/${path}`, Authorization, requirePermission(permissionResource, "create"), ...(upload ? [upload] : []), controller.create);
  // Register protected full update and optional upload middleware.
  app.put(`/api/${path}/${compositePath}`, Authorization, requirePermission(permissionResource, "update"), ...(upload ? [upload] : []), controller.update);
  // Register protected partial update and optional upload middleware.
  app.patch(`/api/${path}/${compositePath}`, Authorization, requirePermission(permissionResource, "update"), ...(upload ? [upload] : []), controller.update);
  // Register protected deletion.
  app.delete(`/api/${path}/${compositePath}`, Authorization, requirePermission(permissionResource, "delete"), controller.remove);
};

// Register both Huawei image and PDF catalog resources.
const HuaweiCatalogRoute = (app) => {
  // Huawei product image routes use image upload handling.
  register(app, "huawei-product-images", controllers.productImages, ":id", uploadImage, "huaweiImages");
  // Huawei product PDF routes use PDF upload handling.
  register(app, "huawei-product-pdfs", controllers.productPdfs, ":id", uploadPdf, "huaweiPdfs");
};

// Export the route-registration function.
module.exports = HuaweiCatalogRoute;
