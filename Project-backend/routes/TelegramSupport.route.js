// Import Telegram-support handlers.
const controller = require("../controller/TelegramSupport.controller");
// Import authentication and permission helpers.
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;

// Register Telegram support endpoints.
const TelegramSupportRoute = (app) => {
  // Public endpoint used by the floating support button.
  app.get("/api/telegram-support", controller.getPublicTelegramSupport);
  // Protected dashboard endpoint.
  app.get("/api/telegram-support/manage", Authorization, requirePermission("telegram", "view"), controller.getTelegramSupport);
  // Protected support-record creation endpoint.
  app.post("/api/telegram-support", Authorization, requirePermission("telegram", "create"), controller.createTelegramSupport);
  // Protected full support-record update endpoint.
  app.put("/api/telegram-support/:id", Authorization, requirePermission("telegram", "update"), controller.updateTelegramSupport);
  // Protected partial support-record update endpoint.
  app.patch("/api/telegram-support/:id", Authorization, requirePermission("telegram", "update"), controller.updateTelegramSupport);
  // Protected support-record deletion endpoint.
  app.delete("/api/telegram-support/:id", Authorization, requirePermission("telegram", "delete"), controller.deleteTelegramSupport);
};

// Export the route-registration function.
module.exports = TelegramSupportRoute;
