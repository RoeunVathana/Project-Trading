// Import handlers for reading and changing categories.
const {
  getCategories,
  getTopCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controller/Category.controller");
// Import JWT authentication middleware.
const Authorization = require("../middlewares/Authorization");
// Import the permission middleware factory.
const { requirePermission } = Authorization;

// Register category endpoints on the Express app.
const CategoryRoute = (app) => {
  // Public endpoint for all categories.
  app.get("/api/categories", getCategories);
  // Public endpoint for the most-viewed categories.
  app.get("/api/categories/top", getTopCategories);
  // Public endpoint for one category.
  app.get("/api/categories/:id", getCategoryById);
  // Require category-create permission before creating a category.
  app.post("/api/categories", Authorization, requirePermission("categories", "create"), createCategory);
  // Require category-update permission before updating a category.
  app.put("/api/categories/:id", Authorization, requirePermission("categories", "update"), updateCategory);
  // Support PATCH clients for partial category updates.
  app.patch("/api/categories/:id", Authorization, requirePermission("categories", "update"), updateCategory);
  // Require category-delete permission before deleting a category.
  app.delete("/api/categories/:id", Authorization, requirePermission("categories", "delete"), deleteCategory);
};

// Export the route-registration function for index.js.
module.exports = CategoryRoute;
