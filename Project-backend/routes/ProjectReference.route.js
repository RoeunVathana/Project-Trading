const controller = require("../controller/ProjectReference.controller");
const Authorization = require("../middlewares/Authorization");
const { requirePermission } = Authorization;
const { uploadImage } = require("../utils/Upload");

const ProjectReferenceRoute = (app) => {
  const chint = controller.forDivision("chint");
  const huawei = controller.forDivision("huawei");

  app.get("/api/chint-project-references/manage", Authorization, requirePermission("chintreferences", "view"), chint.getAll);
  app.get("/api/chint-project-references/manage/:id", Authorization, requirePermission("chintreferences", "view"), chint.getById);
  app.get("/api/chint-project-references", chint.getAll);
  app.get("/api/chint-project-references/:id", chint.getById);
  app.post("/api/chint-project-references", Authorization, requirePermission("chintreferences", "create"), uploadImage, chint.create);
  app.put("/api/chint-project-references/:id", Authorization, requirePermission("chintreferences", "update"), uploadImage, chint.update);
  app.patch("/api/chint-project-references/:id", Authorization, requirePermission("chintreferences", "update"), uploadImage, chint.update);
  app.delete("/api/chint-project-references/:id", Authorization, requirePermission("chintreferences", "delete"), chint.remove);

  app.get("/api/huawei-project-references/manage", Authorization, requirePermission("huaweireferences", "view"), huawei.getAll);
  app.get("/api/huawei-project-references/manage/:id", Authorization, requirePermission("huaweireferences", "view"), huawei.getById);
  app.get("/api/huawei-project-references", huawei.getAll);
  app.get("/api/huawei-project-references/:id", huawei.getById);
  app.post("/api/huawei-project-references", Authorization, requirePermission("huaweireferences", "create"), uploadImage, huawei.create);
  app.put("/api/huawei-project-references/:id", Authorization, requirePermission("huaweireferences", "update"), uploadImage, huawei.update);
  app.patch("/api/huawei-project-references/:id", Authorization, requirePermission("huaweireferences", "update"), uploadImage, huawei.update);
  app.delete("/api/huawei-project-references/:id", Authorization, requirePermission("huaweireferences", "delete"), huawei.remove);

};

module.exports = ProjectReferenceRoute;
