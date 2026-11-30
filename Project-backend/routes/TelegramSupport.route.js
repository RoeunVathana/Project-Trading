const controller = require("../controller/TelegramSupport.controller");
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;

const TelegramSupportRoute = (app) => {
  app.get("/api/telegram-support", controller.getPublicTelegramSupport);
  app.get("/api/telegram-support/manage", Authorization, requirePermission("telegram", "view"), controller.getTelegramSupport);
  app.post("/api/telegram-support", Authorization, requirePermission("telegram", "create"), controller.createTelegramSupport);
  app.put("/api/telegram-support/:id", Authorization, requirePermission("telegram", "update"), controller.updateTelegramSupport);
  app.patch("/api/telegram-support/:id", Authorization, requirePermission("telegram", "update"), controller.updateTelegramSupport);
  app.delete("/api/telegram-support/:id", Authorization, requirePermission("telegram", "delete"), controller.deleteTelegramSupport);
};

module.exports = TelegramSupportRoute;
