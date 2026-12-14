// Import generic PDF CRUD handlers.
const {
  getAll,
  getById,
  create,
  update,
  remove,
} = require("../controller/MachinePdf.controller");
// Import PDF validation and storage middleware.
const { uploadPdf } = require("../utils/PdfUpload");
// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;

// Register machine-PDF endpoints.
const MachinePdfRoute = (app) => {
  // Public PDF list endpoint.
  app.get("/api/machine-pdfs", getAll);
  // Public PDF detail endpoint.
  app.get("/api/machine-pdfs/:id", getById);
  // Protected PDF creation endpoint with file upload.
  app.post("/api/machine-pdfs", Authorization, requirePermission("pdfs", "create"), uploadPdf, create);
  // Protected full PDF update endpoint.
  app.put("/api/machine-pdfs/:id", Authorization, requirePermission("pdfs", "update"), uploadPdf, update);
  // Protected partial PDF update endpoint.
  app.patch("/api/machine-pdfs/:id", Authorization, requirePermission("pdfs", "update"), uploadPdf, update);
  // Protected PDF deletion endpoint.
  app.delete("/api/machine-pdfs/:id", Authorization, requirePermission("pdfs", "delete"), remove);
};

// Export the route-registration function.
module.exports = MachinePdfRoute;
