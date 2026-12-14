// Import machine read and write handlers.
const {
  getMachines,
  getMachineById,
  getTopMachines,
  recordMachineView,
  createMachine,
  updateMachine,
  deleteMachine,
} = require("../controller/Machine.controller");
// Import multipart image/video upload middleware.
const { uploadMachineMedia } = require("../utils/Upload");
// Import JWT authentication and permission checks.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;
// Import the in-memory rate limiter factory.
const { createRateLimiter } = require("../middlewares/RateLimit");

// Limit product-view counting to 60 requests per IP per minute.
const machineViewRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: "Too many product view requests. Please try again later.",
});

// Register machine catalog endpoints.
const MachineRoute = (app) => {
  // Public machine list endpoint.
  app.get("/api/machines", getMachines);
  // Public top-machine analytics endpoint.
  app.get("/api/machines/top", getTopMachines);
  // Public machine detail endpoint.
  app.get("/api/machines/:id", getMachineById);
  // Public endpoint that increments a machine view count.
  app.post("/api/machines/:id/view", machineViewRateLimit, recordMachineView);
  // Protected machine creation endpoint with media upload support.
  app.post("/api/machines", Authorization, requirePermission("machines", "create"), uploadMachineMedia, createMachine);
  // Protected full machine update endpoint.
  app.put("/api/machines/:id", Authorization, requirePermission("machines", "update"), uploadMachineMedia, updateMachine);
  // Protected partial machine update endpoint.
  app.patch("/api/machines/:id", Authorization, requirePermission("machines", "update"), uploadMachineMedia, updateMachine);
  // Protected machine deletion endpoint.
  app.delete("/api/machines/:id", Authorization, requirePermission("machines", "delete"), deleteMachine);
};

// Export the route-registration function.
module.exports = MachineRoute;
