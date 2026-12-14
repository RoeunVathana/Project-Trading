// Use the file system to create the PDF folder and validate file signatures.
const fs = require("fs");
// Use path helpers to build safe PDF file paths.
const path = require("path");
// Generate unique stored filenames.
const { randomUUID } = require("crypto");
// Receive PDF files from multipart form requests.
const multer = require("multer");
// Record validation and cleanup errors.
const { logError } = require("../middlewares/LogError");

// Store PDFs in the backend's public PDF directory.
const pdfDirectory = path.resolve(__dirname, "../Public/pdf");
// This URL prefix is saved in API responses for downloadable PDFs.
const pdfUrlPrefix = "/pdf/";
// Limit PDF uploads to 250 MB.
const MAX_PDF_SIZE_MB = 250;
// Convert the limit to bytes for Multer.
const MAX_PDF_FILE_SIZE = MAX_PDF_SIZE_MB * 1024 * 1024;

// Create the directory once when this module is loaded.
fs.mkdirSync(pdfDirectory, { recursive: true });

// Store each uploaded PDF with a generated filename.
const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, pdfDirectory),
  filename: (_req, _file, callback) => {
    // Do not trust the original filename when choosing the stored name.
    const filename = `${Date.now()}-${randomUUID()}.pdf`;
    callback(null, filename);
  },
});

// Accept only files whose submitted extension is PDF and enforce the size limit.
const multerUpload = multer({
  storage,
  fileFilter: (_req, file, callback) => {
    if (path.extname(file.originalname).toLowerCase() === ".pdf") {
      return callback(null, true);
    }
    return callback(new Error("Only PDF files are allowed."));
  },
  limits: { fileSize: MAX_PDF_FILE_SIZE },
});

// Convert Multer's stored file into the public URL used by the API.
const getPdfUrl = (file) => (file ? `${pdfUrlPrefix}${file.filename}` : null);

// Safely remove a PDF when a record is deleted or replaced.
const removePdf = (fileUrl) => {
  if (typeof fileUrl !== "string" || !fileUrl.startsWith(pdfUrlPrefix)) return;

  // Read only the filename after the known URL prefix.
  const filename = fileUrl.slice(pdfUrlPrefix.length);
  if (!filename || path.basename(filename) !== filename) return;

  // Resolve the path and prevent traversal outside the PDF directory.
  const filePath = path.resolve(pdfDirectory, filename);
  if (!filePath.startsWith(`${pdfDirectory}${path.sep}`)) return;

  try {
    // Delete the file and ignore a file that is already gone.
    fs.unlinkSync(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      void logError("PdfFileCleanup", error);
    }
  }
};

// Build the legacy metadata shape used by older product endpoints.
const getPdfMetadata = (file) => ({
  fileName: path.basename(file.originalname.replace(/\\/g, "/")) || "document.pdf",
  filePath: getPdfUrl(file),
  fileSize: file.size,
});

// Build the detailed metadata shape used by the product PDF model.
const getProductPdfMetadata = (file) => ({
  originalFileName: path.basename(file.originalname.replace(/\\/g, "/")) || "document.pdf",
  storedFileName: file.filename,
  filePath: getPdfUrl(file),
  fileSizeBytes: file.size,
  mimeType: "application/pdf",
});

// Confirm the stored bytes start with the PDF magic header.
const isPdfFile = (filePath) => {
  let descriptor;
  try {
    // Read only the first five bytes of the stored file.
    descriptor = fs.openSync(filePath, "r");
    const header = Buffer.alloc(5);
    const bytesRead = fs.readSync(descriptor, header, 0, header.length, 0);
    return bytesRead === header.length && header.toString("ascii") === "%PDF-";
  } catch (error) {
    // Treat unreadable content as invalid and record the reason.
    void logError("PdfFileValidation", error);
    return false;
  } finally {
    // Close the file descriptor in every outcome.
    if (descriptor !== undefined) fs.closeSync(descriptor);
  }
};

// Middleware that receives and validates one multipart field named "file".
const uploadPdf = (req, res, next) => {
  multerUpload.single("file")(req, res, (error) => {
    if (error) {
      // Remove a partial file before sending the upload error response.
      if (req.file) removePdf(getPdfUrl(req.file));
      const isTooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      return res.status(isTooLarge ? 413 : 400).json({
        success: false,
        message: isTooLarge
          ? `PDF too large. Maximum size is ${MAX_PDF_SIZE_MB}MB.`
          : error.message,
      });
    }

    // Validate the actual content instead of trusting the extension alone.
    if (req.file && !isPdfFile(req.file.path)) {
      removePdf(getPdfUrl(req.file));
      return res.status(400).json({
        success: false,
        message: "The uploaded file is not a valid PDF.",
      });
    }

    return next();
  });
};

module.exports = {
  uploadPdf,
  MAX_PDF_FILE_SIZE,
  getPdfUrl,
  getPdfMetadata,
  getProductPdfMetadata,
  removePdf,
};
