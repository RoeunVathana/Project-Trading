require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("path");
const db = require("./models");
const cors = require("cors");
const { logError } = require("./middlewares/LogError");

const app = express();
const PORT = process.env.PORT || 3000;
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

const isPublicCachePath = (pathname) => PUBLIC_CACHE_PATHS.some((pattern) => pattern.test(pathname));

// Middleware
app.disable("x-powered-by");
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
  if (process.env.NODE_ENV === "production") {
    res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});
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
app.use(express.json({ limit: "2mb", strict: true }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

// Public catalog GETs are safe to reuse briefly between page navigations.
// Authenticated dashboard requests stay uncached so permission/profile changes
// are reflected immediately.
app.use("/api", (req, res, next) => {
  const isPublicCatalogRequest = req.method === "GET"
    && !req.get("authorization")
    && isPublicCachePath(req.path);
  if (isPublicCatalogRequest) {
    res.set("Cache-Control", "public, max-age=15, stale-while-revalidate=30");
  } else {
    res.set("Cache-Control", "no-store, private");
  }
  next();
});

// Uploaded media uses unique filenames, so cache it aggressively between visits.
const mediaStaticOptions = {
  maxAge: "30d",
  immutable: true,
  etag: true,
  lastModified: true,
};
app.use("/image", express.static(path.join(__dirname, "Public/image"), mediaStaticOptions));
app.use("/video", express.static(path.join(__dirname, "Public/video"), mediaStaticOptions));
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
const TelegramSupportRoute = require("./routes/TelegramSupport.route");
const InquiryRoute = require("./routes/Inquiry.route");
// Routes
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
TelegramSupportRoute(app);
InquiryRoute(app);

app.use("/api", (_req, res) => {
  return res.status(404).json({ success: false, message: "API route not found." });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large." });
  }
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body contains invalid JSON." });
  }
  if (error?.message === "CORS origin is not allowed.") {
    return res.status(403).json({ success: false, message: "Origin is not allowed." });
  }
  void logError("UnhandledRequest", error);
  return res.status(Number(error?.status) >= 400 ? Number(error.status) : 500).json({
    success: false,
    message: "Unable to process the request.",
  });
});

const initializeDatabase = async () => {
  if (process.env.NODE_ENV === "production") {
    await db.sequelize.authenticate();
  } else {
    await db.sequelize.sync();
    const queryInterface = db.sequelize.getQueryInterface();
    const usersTable = await queryInterface.describeTable("Users");
    if (!usersTable.profileImage) {
      await queryInterface.addColumn("Users", "profileImage", {
        type: db.Sequelize.STRING(500),
        allowNull: true,
      });
    }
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
    if (!usersTable.permissions) {
      await queryInterface.addColumn("Users", "permissions", {
        type: db.Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      });
    }
    const inquiriesTable = await queryInterface.describeTable("inquiries");
    if (!inquiriesTable.phone) {
      await queryInterface.addColumn("inquiries", "phone", {
        type: db.Sequelize.STRING(32),
        allowNull: true,
      });
    }
    const machinesTable = await queryInterface.describeTable("machines");
    if (!machinesTable.viewCount) {
      await queryInterface.addColumn("machines", "viewCount", {
        type: db.Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }
    if (!machinesTable.video) {
      await queryInterface.addColumn("machines", "video", {
        type: db.Sequelize.STRING(500),
        allowNull: true,
      });
    }
    if (!machinesTable.description) {
      await queryInterface.addColumn("machines", "description", {
        type: db.Sequelize.TEXT,
        allowNull: true,
      });
    }
    const specsTable = await queryInterface.describeTable("machine_specs");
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
    for (const [column, definition] of Object.entries(specificationContentColumns)) {
      if (!specsTable[column]) {
        await queryInterface.addColumn("machine_specs", column, definition);
      }
    }
    const specificationColumns = [
      "frameVariation",
      "ratedCurrent",
      "voltage",
      "icuIcs",
      "poles",
      "mounting",
      "tripUnit",
    ];
    for (const column of specificationColumns) {
      if (!specsTable[column]) {
        await queryInterface.addColumn("machine_specs", column, {
          type: db.Sequelize.STRING,
          allowNull: true,
        });
      }
    }
    if (specsTable.specName && specsTable.specName.allowNull === false) {
      await queryInterface.changeColumn("machine_specs", "specName", {
        type: db.Sequelize.STRING,
        allowNull: true,
      });
    }
    if (specsTable.specValue && specsTable.specValue.allowNull === false) {
      await queryInterface.changeColumn("machine_specs", "specValue", {
        type: db.Sequelize.STRING,
        allowNull: true,
      });
    }
  }

  console.log("Database ready");
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

initializeDatabase().catch((error) => {
  void logError("DatabaseSync", error);
  process.exitCode = 1;
});
