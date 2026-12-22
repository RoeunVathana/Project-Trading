// Load environment variables before reading server configuration.
require("dotenv").config({ quiet: true });

// Import the HTTP server framework and path utilities.
const express = require("express");
const path = require("path");
// Load Sequelize models and the database connection.
const db = require("./models");
// Import cross-origin request support.
const cors = require("cors");
// Import the global error logger.
const { logError } = require("./middlewares/LogError");

// Create the Express application instance.
const app = express();
// Read the listening port, defaulting to 3000 locally.
const PORT = process.env.PORT || 3000;
// Convert comma-separated allowed origins into an array.
const corsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.NODE_ENV === "production" && !process.env.TOKEN_SECRET) {
  throw new Error("TOKEN_SECRET must be configured in production.");
}
if (process.env.NODE_ENV === "production" && !corsOrigins.length) {
  throw new Error("CORS_ORIGINS must be configured in production.");
}

// These public GET endpoints may use short-lived browser/proxy caching.
const PUBLIC_CACHE_PATHS = [
  /^\/categories(?:\/top|\/[1-9]\d*)?$/,
  /^\/machines(?:\/top|\/[1-9]\d*)?$/,
  /^\/machine-galleries(?:\/[1-9]\d*)?$/,
  /^\/machine-specs(?:\/[1-9]\d*)?$/,
  /^\/machine-pdfs(?:\/[1-9]\d*)?$/,
  /^\/huawei(?:\/[1-9]\d*)?$/,
  /^\/huawei-categories(?:\/[1-9]\d*)?$/,
  /^\/huawei-product-images(?:\/[1-9]\d*)?$/,
  /^\/huawei-product-pdfs(?:\/[1-9]\d*)?$/,
  /^\/(?:chint|huawei)-project-references(?:\/[1-9]\d*)?$/,
  /^\/telegram-support$/,
];

// Check whether a request path belongs to the public catalog list.
const isPublicCachePath = (pathname) => PUBLIC_CACHE_PATHS.some((pattern) => pattern.test(pathname));

// Middleware
// Hide the Express server signature.
app.disable("x-powered-by");
// Add security headers to every response.
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-DNS-Prefetch-Control": "off",
    "X-Download-Options": "noopen",
    "X-Permitted-Cross-Domain-Policies": "none",
    "Origin-Agent-Cluster": "?1",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  });
  // Send HSTS only when the application is deployed over HTTPS in production.
  if (process.env.NODE_ENV === "production") {
    res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});
// Restrict browser origins according to the configured allowlist.
app.use(cors({
  origin: (origin, callback) => {
    const allowAllInDevelopment = process.env.NODE_ENV !== "production" && !corsOrigins.length;
    if (!origin || allowAllInDevelopment || corsOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("CORS origin is not allowed."));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: false,
}));
// Parse JSON request bodies up to two megabytes.
app.use(express.json({ limit: "2mb", strict: true }));
// Parse simple URL-encoded form bodies up to one megabyte.
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

// Public catalog GETs are safe to reuse briefly between page navigations.
// Authenticated dashboard requests stay uncached so permission/profile changes
// are reflected immediately.
app.use("/api", (req, res, next) => {
  // Cache only unauthenticated GET requests to known public catalog paths.
  const isPublicCatalogRequest = req.method === "GET"
    && !req.get("authorization")
    && isPublicCachePath(req.path);
  if (isPublicCatalogRequest) {
    // Allow short public caching with stale-while-revalidate behavior.
    res.set("Cache-Control", "public, max-age=15, stale-while-revalidate=30");
  } else {
    // Do not cache dashboard or mutation responses.
    res.set("Cache-Control", "no-store, private");
  }
  // Continue to the matching API route.
  next();
});

// Uploaded media uses unique filenames, so cache it aggressively between visits.
// These options allow browsers to reuse immutable uploaded files.
const mediaStaticOptions = {
  maxAge: "30d",
  immutable: true,
  etag: true,
  lastModified: true,
};
// Serve stored images under /image.
app.use("/image", express.static(path.join(__dirname, "Public/image"), mediaStaticOptions));
// Serve stored videos under /video.
app.use("/video", express.static(path.join(__dirname, "Public/video"), mediaStaticOptions));
app.use("/site-video", express.static(path.join(__dirname, "Public/video"), mediaStaticOptions));
app.use("/site-font", express.static(path.join(__dirname, "Public/font"), mediaStaticOptions));
// Serve stored PDFs under /pdf.
app.use("/pdf", express.static(path.join(__dirname, "Public/pdf"), mediaStaticOptions));

const ProductRoute = require("./routes/Product.route");
const CategoryRoute = require("./routes/Category.route");
const MachineRoute = require("./routes/Machine.route");
const MachineGalleryRoute = require("./routes/MachineGallery.route");
const MachineSpecRoute = require("./routes/MachineSpec.route");
const MachinePdfRoute = require("./routes/MachinePdf.route");
const UserRoute = require("./routes/User.route");
const HuaweiRoute = require("./routes/Huawei.route");
const HuaweiCategoryRoute = require("./routes/HuaweiCategory.route");
const HuaweiCatalogRoute = require("./routes/HuaweiCatalog.route");
const ProjectReferenceRoute = require("./routes/ProjectReference.route");
const DistributionPartnerRoute = require("./routes/DistributionPartner.route");
const TelegramSupportRoute = require("./routes/TelegramSupport.route");
const InquiryRoute = require("./routes/Inquiry.route");
const SiteContentRoute = require("./routes/SiteContent.route");
// Register all application routes on the Express app.
ProductRoute(app);
CategoryRoute(app);
MachineRoute(app);
MachineGalleryRoute(app);
MachineSpecRoute(app);
MachinePdfRoute(app);
UserRoute(app);
HuaweiRoute(app);
HuaweiCategoryRoute(app);
HuaweiCatalogRoute(app);
ProjectReferenceRoute(app);
DistributionPartnerRoute(app);
TelegramSupportRoute(app);
InquiryRoute(app);
SiteContentRoute(app);

// Return a consistent JSON response when no API route matched.
app.use("/api", (_req, res) => {
  return res.status(404).json({ success: false, message: "API route not found." });
});

// Handle parser, CORS, and unexpected errors after all routes.
app.use((error, _req, res, next) => {
  // Delegate to Express when another middleware already sent headers.
  if (res.headersSent) return next(error);
  // Return 413 for oversized request bodies.
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large." });
  }
  // Return 400 for malformed JSON.
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body contains invalid JSON." });
  }
  // Convert the internal CORS error into a safe public message.
  if (error?.message === "CORS origin is not allowed.") {
    return res.status(403).json({ success: false, message: "Origin is not allowed." });
  }
  // Record unexpected errors without exposing stack traces to clients.
  void logError("UnhandledRequest", error);
  // Use a valid error status when one was supplied; otherwise return 500.
  return res.status(Number(error?.status) >= 400 ? Number(error.status) : 500).json({
    success: false,
    message: "Unable to process the request.",
  });
});

// Connect to the database and prepare compatibility columns in development.
const initializeDatabase = async () => {
  // Production uses migrations and only verifies connectivity at startup.
  if (process.env.NODE_ENV === "production") {
    await db.sequelize.authenticate();
  } else {
    // Development synchronizes model definitions for local work.
    await db.sequelize.sync();
    // Get the Sequelize schema helper for compatibility checks.
    const queryInterface = db.sequelize.getQueryInterface();
    // Read the current Users table definition.
    const usersTable = await queryInterface.describeTable("Users");
    // Add profileImage when an older local database does not have it.
    if (!usersTable.profileImage) {
      await queryInterface.addColumn("Users", "profileImage", {
        type: db.Sequelize.STRING(500),
        allowNull: true,
      });
    }
    // Add roles and promote the known admin account when needed.
    if (!usersTable.role) {
      await queryInterface.addColumn("Users", "role", {
        type: db.Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "staff",
      });
      const { queryGenerator } = queryInterface;
      const usersTableName = queryGenerator.quoteTable("Users");
      const roleColumn = queryGenerator.quoteIdentifier("role");
      const usernameColumn = queryGenerator.quoteIdentifier("username");
      const idColumn = queryGenerator.quoteIdentifier("id");
      await db.sequelize.query(
        `UPDATE ${usersTableName} SET ${roleColumn} = 'admin' WHERE LOWER(${usernameColumn}) = 'admin'`,
      );
      const [admins] = await db.sequelize.query(
        `SELECT ${idColumn} FROM ${usersTableName} WHERE ${roleColumn} = 'admin' LIMIT 1`,
      );
      if (!admins.length) {
        await db.sequelize.query(
          `UPDATE ${usersTableName} SET ${roleColumn} = 'admin' WHERE ${idColumn} = (SELECT ${idColumn} FROM ${usersTableName} ORDER BY ${idColumn} ASC LIMIT 1)`,
        );
      }
    }
    // Add JSON permissions for staff access control.
    if (!usersTable.permissions) {
      await queryInterface.addColumn("Users", "permissions", {
        type: db.Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      });
    }
    // Add phone support to older inquiry tables.
    const inquiriesTable = await queryInterface.describeTable("inquiries");
    if (!inquiriesTable.phone) {
      await queryInterface.addColumn("inquiries", "phone", {
        type: db.Sequelize.STRING(32),
        allowNull: true,
      });
    }
    // Add machine view statistics to older machine tables.
    const machinesTable = await queryInterface.describeTable("machines");
    if (!machinesTable.viewCount) {
      await queryInterface.addColumn("machines", "viewCount", {
        type: db.Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }
    // Add optional machine video storage to older machine tables.
    if (!machinesTable.video) {
      await queryInterface.addColumn("machines", "video", {
        type: db.Sequelize.STRING(500),
        allowNull: true,
      });
    }
    // Add machine descriptions to older machine tables.
    if (!machinesTable.description) {
      await queryInterface.addColumn("machines", "description", {
        type: db.Sequelize.TEXT,
        allowNull: true,
      });
    }
    // Read the current machine specification table definition.
    const specsTable = await queryInterface.describeTable("machine_specs");
    // Define newer structured specification columns.
    const specificationContentColumns = {
      section: {
        type: db.Sequelize.STRING(160),
        allowNull: true,
      },
      label: {
        type: db.Sequelize.STRING(160),
        allowNull: true,
      },
      value: {
        type: db.Sequelize.TEXT,
        allowNull: true,
      },
      sortOrder: {
        type: db.Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    };
    // Add each missing structured column to local development databases.
    for (const [column, definition] of Object.entries(specificationContentColumns)) {
      if (!specsTable[column]) {
        await queryInterface.addColumn("machine_specs", column, definition);
      }
    }
    // Define legacy product specification columns used by older records.
    const specificationColumns = [
      "frameVariation",
      "ratedCurrent",
      "voltage",
      "icuIcs",
      "poles",
      "mounting",
      "tripUnit",
    ];
    // Add every missing legacy column.
    for (const column of specificationColumns) {
      if (!specsTable[column]) {
        await queryInterface.addColumn("machine_specs", column, {
          type: db.Sequelize.STRING,
          allowNull: true,
        });
      }
    }
    // Make older specName columns nullable for the newer data format.
    if (specsTable.specName && specsTable.specName.allowNull === false) {
      await queryInterface.changeColumn("machine_specs", "specName", {
        type: db.Sequelize.STRING,
        allowNull: true,
      });
    }
    // Make older specValue columns nullable for the newer data format.
    if (specsTable.specValue && specsTable.specValue.allowNull === false) {
      await queryInterface.changeColumn("machine_specs", "specValue", {
        type: db.Sequelize.STRING,
        allowNull: true,
      });
    }
  }

  // The database is ready, so start accepting HTTP requests.
  console.log("Database ready");
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

// Start initialization and mark the process as failed when setup cannot complete.
initializeDatabase().catch((error) => {
  void logError("DatabaseSync", error);
  process.exitCode = 1;
});
