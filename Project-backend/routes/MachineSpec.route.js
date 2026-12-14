// Import generic specification CRUD handlers.
const {
  getAll,
  getById,
  create,
  update,
  remove,
} = require("../controller/MachineSpec.controller");
// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;

// Register machine-specification endpoints.
const MachineSpecRoute = (app) => {
  // Public specification list endpoint.
  app.get("/api/machine-specs", getAll);
  // Public specification detail endpoint.
  app.get("/api/machine-specs/:id", getById);
  // Protected specification creation endpoint.
  app.post("/api/machine-specs", Authorization, requirePermission("specs", "create"), create);
  // Protected full specification update endpoint.
  app.put("/api/machine-specs/:id", Authorization, requirePermission("specs", "update"), update);
  // Protected partial specification update endpoint.
  app.patch("/api/machine-specs/:id", Authorization, requirePermission("specs", "update"), update);
  // Protected specification deletion endpoint.
  app.delete("/api/machine-specs/:id", Authorization, requirePermission("specs", "delete"), remove);
};

// Export the route-registration function.
module.exports = MachineSpecRoute;
