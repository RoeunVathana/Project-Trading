// Import account and authentication handlers.
const {
  register,
  login,
  googleLogin,
  getCurrentUser,
  getUsers,
  updateUser,
  updateCurrentUser,
  deleteUser,
} = require("../controller/User.controller");
// Import JWT authentication and role checks.
const Authorization = require("../middlewares/Authorization");
const { requireRole } = Authorization;
// Import profile-image upload middleware.
const { uploadImage } = require("../utils/Upload");
// Import login and registration rate limiting.
const { createRateLimiter } = require("../middlewares/RateLimit");

// Allow at most ten login attempts per IP in fifteen minutes.
const loginRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many sign-in attempts. Please try again later.",
});
// Allow at most five registrations per IP in one hour.
const registrationRateLimit = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: "Too many registration attempts. Please try again later.",
});

// Register user and authentication endpoints.
const UserRoute = (app) => {
  // Only administrators can list users.
  app.get("/api/users", Authorization, requireRole("admin"), getUsers);
  // Dashboard administrator endpoint for creating users.
  app.post("/api/users/manage", Authorization, requireRole("admin"), uploadImage, register);
  // Backward-compatible administrator create endpoint.
  app.post("/api/users", Authorization, requireRole("admin"), uploadImage, register);
  // Bootstrap registration is rate limited and only works when allowed by the controller.
  app.post("/api/users/register", registrationRateLimit, uploadImage, register);
  // Public login endpoint with brute-force protection.
  app.post("/api/users/login", loginRateLimit, login);
  // Google identity must be verified by Firebase and match an existing dashboard user.
  app.post("/api/users/login/google", loginRateLimit, googleLogin);
  // Return the currently authenticated user.
  app.get("/api/users/me", Authorization, getCurrentUser);
  // Allow the current user to update their own account.
  app.put("/api/users/me", Authorization, uploadImage, updateCurrentUser);
  // Support partial current-user updates.
  app.patch("/api/users/me", Authorization, uploadImage, updateCurrentUser);
  // Only administrators can update another user.
  app.put("/api/users/:id", Authorization, requireRole("admin"), uploadImage, updateUser);
  // Support partial administrator updates.
  app.patch("/api/users/:id", Authorization, requireRole("admin"), uploadImage, updateUser);
  // Only administrators can delete users.
  app.delete("/api/users/:id", Authorization, requireRole("admin"), deleteUser);
};

// Export the route-registration function.
module.exports = UserRoute;
