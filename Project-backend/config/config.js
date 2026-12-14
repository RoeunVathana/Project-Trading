// Import path utilities for locating the backend .env file.
const path = require("path");

// Load environment variables from Project-backend/.env.
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
  quiet: true,
});

// Select the database driver, defaulting to PostgreSQL.
const dialect = process.env.DB_DIALECT || "postgres";
// Use DATABASE_URL when a hosted database provides one connection string.
const useDatabaseUrl = Boolean(process.env.DATABASE_URL);
// Enable SSL only when the environment explicitly requests it.
const sslEnabled = String(process.env.DB_SSL || "").toLowerCase() === "true";
// Reject untrusted database certificates unless explicitly disabled.
const sslRejectUnauthorized = String(process.env.DB_SSL_REJECT_UNAUTHORIZED || "true").toLowerCase() !== "false";

// Build the standard Sequelize connection configuration.
const baseConfig = {
  username: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "tradingDB",
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 5432),
  dialect,
  // Enable SQL logging only when DB_LOGGING is true.
  logging: process.env.DB_LOGGING === "true" ? console.log : false,
};

// Add PostgreSQL SSL settings when SSL is enabled.
if (sslEnabled && dialect === "postgres") {
  baseConfig.dialectOptions = {
    ssl: {
      require: true,
      rejectUnauthorized: sslRejectUnauthorized,
    },
  };
}

// Prefer DATABASE_URL when available; otherwise use the individual fields above.
const config = useDatabaseUrl
  ? {
      ...baseConfig,
      use_env_variable: "DATABASE_URL",
    }
  : baseConfig;

module.exports = {
  // Use the same configuration for development.
  development: config,
  // Use the same configuration for tests.
  test: config,
  // Use the same configuration for production.
  production: config,
};
