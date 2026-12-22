// Import JWT verification helpers.
const jwt = require("jsonwebtoken");
// Import the User model so tokens can be checked against current account data.
const { User } = require("../models");
// Import centralized error logging.
const { logError } = require("./LogError");

// Roles accepted by the dashboard.
const USER_ROLES = Object.freeze(["admin", "staff"]);
// Actions accepted in a permission string.
const PERMISSION_ACTIONS = Object.freeze(["view", "create", "update", "delete"]);
// Resources that can be protected by the dashboard permission system.
const PERMISSION_RESOURCES = Object.freeze([
  "machines",
  "categories",
  "gallery",
  "specs",
  "pdfs",
  "huawei",
  "huaweicategories",
  "huaweiimages",
  "huaweipdfs",
  "chintreferences",
  "huaweireferences",
  "distributionpartners",
  "telegram",
  "inquiries",
  "sitecontent",
]);

// Convert permissions from JSON, comma-separated text, or arrays into safe values.
const normalizePermissions = (value) => {
  // Start with the value supplied by the user record.
  let entries = value;
  // Parse string permissions as JSON first.
  if (typeof entries === "string") {
    try {
      entries = JSON.parse(entries);
    } catch {
      // Fall back to comma-separated permission text.
      entries = entries.split(",");
    }
  }
  // Invalid permission containers produce no permissions.
  if (!Array.isArray(entries)) return [];

  // Trim, lowercase, validate, and deduplicate permission strings.
  return [...new Set(entries
    .filter((permission) => typeof permission === "string")
    .map((permission) => permission.trim().toLowerCase())
    .filter((permission) => {
      const [resource, action] = permission.split(":");
      return PERMISSION_RESOURCES.includes(resource) && PERMISSION_ACTIONS.includes(action);
    }))];
};

// Check whether one user can perform one action on one resource.
const hasPermission = (user, resource, action) => {
  // Administrators bypass individual permission entries.
  if (user?.role === "admin") return true;
  // Build the normalized resource:action permission string.
  const permission = `${String(resource).trim().toLowerCase()}:${String(action).trim().toLowerCase()}`;
  // Check the normalized permission list.
  return normalizePermissions(user?.permissions).includes(permission);
};

// Verify only HS256 access tokens.
const verifyAccessToken = (token, secret) => jwt.verify(token, secret, { algorithms: ["HS256"] });

// Express middleware that authenticates a request using a Bearer token.
const Authorization = async (req, res, next) => {
  // Read the JWT secret from the environment.
  const secret = process.env.TOKEN_SECRET;
  // Refuse authentication when the server is not configured securely.
  if (!secret) {
    const error = new Error("TOKEN_SECRET is not configured.");
    void logError("Authorization", error);
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured.",
    });
  }

  // Read the Authorization HTTP header.
  const authorization = req.get("authorization") || "";
  // Extract the token after the Bearer scheme.
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  // Reject requests without a valid Bearer header.
  if (!match) {
    return res.status(401).json({
      success: false,
      message: "A Bearer token is required.",
    });
  }

  try {
    // Verify the token signature and expiration.
    const payload = verifyAccessToken(match[1].trim(), secret);
    // Require an object payload with a user subject ID.
    if (!payload || typeof payload !== "object" || !payload.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token.",
      });
    }

    // Reload the user so removed users and changed permissions take effect immediately.
    const user = await User.findByPk(payload.sub, {
      attributes: ["id", "username", "email", "role", "permissions", "profileImage"],
    });
    // Reject tokens for users that no longer exist.
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token.",
      });
    }

    // Attach current account information to the request.
    req.user = {
      ...payload,
      sub: String(user.id),
      username: user.username,
      email: user.email,
      role: user.role,
      permissions: normalizePermissions(user.permissions),
      profileImage: user.profileImage,
    };
    // Attach the Sequelize account instance for controllers that need it.
    req.account = user;
    // Continue to the protected route.
    return next();
  } catch (error) {
    // Treat all known JWT failures as unauthorized requests.
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token.",
      });
    }
    // Log unexpected authentication errors and return a safe response.
    return logError("Authorization", error, res, "Unable to verify the token.");
  }
};

// Create middleware that allows only selected user roles.
const requireRole = (...roles) => {
  // Flatten role arguments and keep only supported roles.
  const allowedRoles = roles.flat().filter((role) => USER_ROLES.includes(role));

  // Return the actual Express middleware.
  return (req, res, next) => {
    // Reject users whose current role is not allowed.
    if (!allowedRoles.includes(req.user?.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });
    }
    // Continue when the role is accepted.
    return next();
  };
};

// Create middleware that requires one resource action permission.
const requirePermission = (resource, action) => (req, res, next) => {
  // Normalize the configuration values before checking them.
  const normalizedResource = String(resource).trim().toLowerCase();
  const normalizedAction = String(action).trim().toLowerCase();
  // Catch programming mistakes in route permission configuration.
  if (!PERMISSION_RESOURCES.includes(normalizedResource) || !PERMISSION_ACTIONS.includes(normalizedAction)) {
    return res.status(500).json({
      success: false,
      message: "Invalid permission configuration.",
    });
  }
  // Reject authenticated users who lack the requested permission.
  if (!hasPermission(req.user, normalizedResource, normalizedAction)) {
    return res.status(403).json({
      success: false,
      message: `You do not have ${action} permission for ${resource}.`,
    });
  }
  // Continue to the controller when access is allowed.
  return next();
};

// Keep the previous factory export available for existing route imports.
module.exports = Authorization;
// Also expose named middleware helpers for controllers and tests.
module.exports.Authorization = Authorization;
module.exports.validate_token = () => Authorization;
module.exports.requireRole = requireRole;
module.exports.requirePermission = requirePermission;
module.exports.hasPermission = hasPermission;
module.exports.normalizePermissions = normalizePermissions;
module.exports.verifyAccessToken = verifyAccessToken;
module.exports.USER_ROLES = USER_ROLES;
module.exports.PERMISSION_ACTIONS = PERMISSION_ACTIONS;
module.exports.PERMISSION_RESOURCES = PERMISSION_RESOURCES;
