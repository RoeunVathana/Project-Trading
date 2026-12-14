// Import asynchronous file operations for error logs.
const fs = require("fs/promises");
// Import path and date formatting helpers.
const path = require("path");
const moment = require("moment");
// Import Express Validator's result reader.
const { validationResult } = require("express-validator");

// Log an error and optionally send a safe HTTP 500 response.
const logError = async (
  controller,
  error,
  res,
  responseMessage = "Internal Server Error",
) => {
  // Convert the controller name into a safe filename label.
  const label = String(controller || "Application").replace(/[^a-z0-9_-]/gi, "_");
  // Format the timestamp for human-readable log entries.
  const timestamp = moment().format("DD/MM/YYYY HH:mm:ss");
  // Store log files in the backend logs directory.
  const logDirectory = path.resolve(__dirname, "../logs");
  // Create one log file per controller and calendar date.
  const filePath = path.join(logDirectory, `${label}-${moment().format("YYYY-MM-DD")}.txt`);
  // Convert any thrown value into a readable error message.
  const errorMessage = error instanceof Error ? error.message : String(error || "Unknown error");
  // Keep the stack trace when the thrown value is an Error object.
  const errorStack = error instanceof Error ? error.stack || "" : "";

  try {
    // Ensure the log directory exists.
    await fs.mkdir(logDirectory, { recursive: true });
    // Append the new error entry to the daily controller log.
    await fs.appendFile(
      filePath,
      `[${timestamp}] [${label}] ${errorMessage}\n${errorStack}\n`,
      "utf8",
    );
  } catch (logWriteError) {
    // Fall back to the console if the log file cannot be written.
    console.error("Error writing to the application log:", logWriteError);
  }

  // Send an HTTP response only when the caller supplied a response object.
  if (res && !res.headersSent) {
    return res.status(500).json({
      success: false,
      message: responseMessage,
    });
  }
};

// Validate express-validator results before a controller runs.
const validateCheck = (req, res, next) => {
  // Read validation errors attached to the current request.
  const errors = validationResult(req);
  // Continue when validation produced no errors.
  if (errors.isEmpty()) {
    return next();
  }

  // Return all validation errors to the client.
  return res.status(400).json({ errors: errors.array() });
};

// Export error logging and validation middleware helpers.
module.exports = { logError, validateCheck };
