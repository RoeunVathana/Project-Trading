// Use the file system to create upload folders and remove rejected files.
const fs = require("fs");
// Use path helpers to build safe, operating-system-independent file paths.
const path = require("path");
// Use Multer to receive multipart image and video uploads.
const multer = require("multer");
// Generate unique names so two uploads cannot overwrite each other.
const { randomUUID } = require("crypto");
// Record cleanup and validation failures without breaking the request flow.
const { logError } = require("../middlewares/LogError");

// Keep uploaded images in the backend's public image directory.
const imageDirectory = path.resolve(__dirname, "../Public/image");
// This URL prefix is returned to the frontend for stored images.
const imageUrlPrefix = "/image/";
// Keep machine videos in a separate public directory.
const videoDirectory = path.resolve(__dirname, "../Public/video");
// This URL prefix is returned to the frontend for stored videos.
const videoUrlPrefix = "/video/";
const siteVideoUrlPrefix = "/site-video/";
const fontDirectory = path.resolve(__dirname, "../Public/font");
const fontUrlPrefix = "/site-font/";
// Limit regular image uploads to 100 MB.
const MAX_IMAGE_SIZE_MB = 100;
// Convert the image limit from megabytes to bytes for Multer.
const MAX_IMAGE_FILE_SIZE = MAX_IMAGE_SIZE_MB * 1024 * 1024;
// Limit machine video uploads to 250 MB.
const MAX_VIDEO_SIZE_MB = 250;
// Convert the video limit from megabytes to bytes for Multer.
const MAX_VIDEO_FILE_SIZE = MAX_VIDEO_SIZE_MB * 1024 * 1024;
const MAX_FONT_SIZE_MB = 30;
// Allow only image extensions that the application knows how to validate.
const allowedExtensions = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".bmp",
  ".tif",
  ".tiff",
]);
// Match each allowed extension with the MIME types accepted for it.
const allowedImageMimeTypes = new Map([
  [".jpg", new Set(["image/jpeg"])],
  [".jpeg", new Set(["image/jpeg"])],
  [".png", new Set(["image/png"])],
  [".gif", new Set(["image/gif"])],
  [".webp", new Set(["image/webp"])],
  [".bmp", new Set(["image/bmp", "image/x-ms-bmp"])],
  [".tif", new Set(["image/tiff"])],
  [".tiff", new Set(["image/tiff"])],
]);
// Restrict videos to common formats supported by the application.
const allowedVideoExtensions = new Set([
  ".mp4",
  ".webm",
  ".mov",
  ".m4v",
  ".avi",
  ".mkv",
  ".mpeg",
  ".mpg",
  ".ogv",
  ".3gp",
]);

// Check the file header so a renamed non-image file is rejected.
const hasImageSignature = (filePath, extension) => {
  let descriptor;
  try {
    // Open the stored file only for reading its first bytes.
    descriptor = fs.openSync(filePath, "r");
    const header = Buffer.alloc(12);
    const bytesRead = fs.readSync(descriptor, header, 0, header.length, 0);
    if (bytesRead < 4) return false;

    // Compare the header against the signature required by each image type.
    const startsWith = (...bytes) => bytes.every((byte, index) => header[index] === byte);
    switch (extension) {
      case ".jpg":
      case ".jpeg":
        return startsWith(0xff, 0xd8, 0xff);
      case ".png":
        return startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
      case ".gif":
        return header.subarray(0, 6).toString("ascii") === "GIF87a"
          || header.subarray(0, 6).toString("ascii") === "GIF89a";
      case ".webp":
        return header.subarray(0, 4).toString("ascii") === "RIFF"
          && header.subarray(8, 12).toString("ascii") === "WEBP";
      case ".bmp":
        return header.subarray(0, 2).toString("ascii") === "BM";
      case ".tif":
      case ".tiff":
        return (startsWith(0x49, 0x49, 0x2a, 0x00) || startsWith(0x4d, 0x4d, 0x00, 0x2a));
      default:
        return false;
    }
  } catch (error) {
    // Treat unreadable files as invalid and keep the error in the server log.
    void logError("ImageFileValidation", error);
    return false;
  } finally {
    // Close the descriptor even when signature validation throws.
    if (descriptor !== undefined) fs.closeSync(descriptor);
  }
};

// Create upload directories when the server starts if they do not exist.
fs.mkdirSync(imageDirectory, { recursive: true });
fs.mkdirSync(videoDirectory, { recursive: true });
fs.mkdirSync(fontDirectory, { recursive: true });

const allowedFontExtensions = new Set([".woff2", ".woff", ".ttf", ".otf"]);
const validFontSignature = (filePath, extension) => {
  let descriptor;
  try {
    descriptor = fs.openSync(filePath, "r");
    const header = Buffer.alloc(4);
    if (fs.readSync(descriptor, header, 0, 4, 0) !== 4) return false;
    const signature = header.toString("latin1");
    return extension === ".woff2" ? signature === "wOF2"
      : extension === ".woff" ? signature === "wOFF"
        : extension === ".otf" ? signature === "OTTO"
          : extension === ".ttf" && (header.equals(Buffer.from([0, 1, 0, 0])) || signature === "true" || signature === "ttcf");
  } catch (error) {
    void logError("FontFileValidation", error);
    return false;
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor);
  }
};
const fontStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, fontDirectory),
  filename: (_req, file, callback) => callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
});
const fontUpload = multer({
  storage: fontStorage,
  fileFilter: (_req, file, callback) => allowedFontExtensions.has(path.extname(file.originalname).toLowerCase())
    ? callback(null, true) : callback(new Error("Use a WOFF2, WOFF, TTF, or OTF font file.")),
  limits: { fileSize: MAX_FONT_SIZE_MB * 1024 * 1024, files: 1 },
});
const uploadFont = (req, res, next) => {
  fontUpload.single("font")(req, res, (error) => {
    if (error) {
      if (req.file) removeFont(getFontUrl(req.file));
      const tooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      return res.status(tooLarge ? 413 : 400).json({ success: false,
        message: tooLarge ? `Font file too large. Maximum size is ${MAX_FONT_SIZE_MB}MB.` : error.message });
    }
    if (req.file && !validFontSignature(req.file.path, path.extname(req.file.originalname).toLowerCase())) {
      removeFont(getFontUrl(req.file));
      return res.status(400).json({ success: false, message: "The uploaded file is not a valid supported font." });
    }
    return next();
  });
};

// Validate an image's extension and MIME type before saving it.
const isAllowedImageFile = (file) => {
  const extension = path.extname(file.originalname).toLowerCase();
  return allowedExtensions.has(extension)
    && allowedImageMimeTypes.get(extension)?.has(file.mimetype);
};

// Store normal image uploads directly in the image directory.
const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, imageDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    // Use a timestamp, UUID, and original extension for a unique safe name.
    const safeName = `${Date.now()}-${randomUUID()}${extension}`;
    callback(null, safeName);
  },
});

// Configure the single-image upload used by category and product endpoints.
const multerUpload = multer({
  storage,
  fileFilter: (_req, file, callback) => {
    if (isAllowedImageFile(file)) return callback(null, true);
    return callback(new Error("Only image files are allowed."));
  },
  limits: { fileSize: MAX_IMAGE_FILE_SIZE },
});

// Choose image or video storage based on the multipart field name.
const machineMediaStorage = multer.diskStorage({
  destination: (_req, file, callback) => {
    callback(null, file.fieldname === "video" ? videoDirectory : imageDirectory);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    // Keep the extension while replacing the user-provided filename.
    const safeName = `${Date.now()}-${randomUUID()}${extension}`;
    callback(null, safeName);
  },
});

// Configure the optional machine image and video fields.
const machineMediaUpload = multer({
  storage: machineMediaStorage,
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === "image" && isAllowedImageFile(file)) {
      return callback(null, true);
    }

    const isVideoMime = typeof file.mimetype === "string" && file.mimetype.startsWith("video/");
    if (file.fieldname === "video" && allowedVideoExtensions.has(extension) && isVideoMime) {
      return callback(null, true);
    }

    return callback(new Error(
      file.fieldname === "video"
        ? "Only supported video files are allowed."
        : "Only image files are allowed.",
    ));
  },
  limits: {
    fileSize: MAX_VIDEO_FILE_SIZE,
    files: 2,
  },
});

// Flatten Multer's field-based file object into one list for cleanup.
const getUploadedFiles = (req) => Object.values(req.files || {}).flat();

// Remove every machine file already written when validation fails.
const discardMachineMedia = (req) => {
  getUploadedFiles(req).forEach((file) => {
    if (file.fieldname === "video") removeVideo(getVideoUrl(file));
    else removeImage(getImageUrl(file));
  });
};

// Middleware that receives, validates, and exposes machine media files.
const uploadMachineMedia = (req, res, next) => {
  machineMediaUpload.fields([
    { name: "image", maxCount: 1 },
    { name: "video", maxCount: 1 },
  ])(req, res, (error) => {
    if (error) {
      // Delete partial uploads before returning the Multer error to the client.
      discardMachineMedia(req);
      const isTooLarge =
        error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      return res.status(isTooLarge ? 413 : 400).json({
        success: false,
        message: isTooLarge
          ? `Video too large. Maximum size is ${MAX_VIDEO_SIZE_MB}MB.`
          : error.message,
      });
    }

    // Read the optional image and video uploaded for this machine.
    const imageFile = req.files?.image?.[0];
    const videoFile = req.files?.video?.[0];
    // Apply the smaller image limit because the combined Multer limit is for video.
    if (imageFile && imageFile.size > MAX_IMAGE_FILE_SIZE) {
      discardMachineMedia(req);
      return res.status(413).json({
        success: false,
        message: `Image too large. Maximum size is ${MAX_IMAGE_SIZE_MB}MB.`,
      });
    }
    // Validate the actual image bytes, not only the extension and MIME type.
    if (imageFile && !hasImageSignature(imageFile.path, path.extname(imageFile.originalname).toLowerCase())) {
      discardMachineMedia(req);
      return res.status(400).json({
        success: false,
        message: "The uploaded image content is invalid.",
      });
    }

    // Preserve the image in req.file for controllers that already use Multer's convention.
    req.file = imageFile;
    // Expose the optional video separately so controllers can save its URL.
    req.videoFile = videoFile;
    return next();
  });
};

// Receive one website video using the same format and size limits as machine videos.
const uploadSiteVideo = (req, res, next) => {
  machineMediaUpload.single("video")(req, res, (error) => {
    if (error) {
      if (req.file) removeVideo(getVideoUrl(req.file));
      const isTooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      return res.status(isTooLarge ? 413 : 400).json({ success: false,
        message: isTooLarge ? `Video too large. Maximum size is ${MAX_VIDEO_SIZE_MB}MB.` : error.message });
    }
    if (req.file && ![".mp4", ".webm"].includes(path.extname(req.file.originalname).toLowerCase())) {
      removeVideo(getVideoUrl(req.file));
      return res.status(400).json({ success: false, message: "Use an MP4 or WebM video." });
    }
    req.videoFile = req.file;
    return next();
  });
};

// Middleware for endpoints that accept one image field named "image".
const uploadImage = (req, res, next) => {
  multerUpload.single("image")(req, res, (error) => {
    if (!error) {
      // A successful Multer upload still needs a real image signature check.
      if (req.file && !hasImageSignature(req.file.path, path.extname(req.file.originalname).toLowerCase())) {
        removeImage(getImageUrl(req.file));
        return res.status(400).json({
          success: false,
          message: "The uploaded image content is invalid.",
        });
      }
      return next();
    }

    // Delete a file that Multer may have created before reporting the error.
    if (req.file) removeImage(getImageUrl(req.file));

    const isTooLarge =
      error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
    return res.status(isTooLarge ? 413 : 400).json({
      success: false,
      message: isTooLarge
        ? `Image too large. Maximum size is ${MAX_IMAGE_SIZE_MB}MB.`
        : error.message,
    });
  });
};

// Middleware for province projects that accept one main image and many gallery images.
const uploadDistributionPartnerMedia = (req, res, next) => {
  multerUpload.fields([
    { name: "image", maxCount: 1 },
    { name: "galleryImages", maxCount: 20 },
  ])(req, res, (error) => {
    const uploadedFiles = getUploadedFiles(req);
    const discardFiles = () => uploadedFiles.forEach((file) => removeImage(getImageUrl(file)));

    if (error) {
      discardFiles();
      const isTooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      return res.status(isTooLarge ? 413 : 400).json({
        success: false,
        message: isTooLarge
          ? `Image too large. Maximum size is ${MAX_IMAGE_SIZE_MB}MB.`
          : error.message,
      });
    }

    const invalidFile = uploadedFiles.find((file) => !hasImageSignature(file.path, path.extname(file.originalname).toLowerCase()));
    if (invalidFile) {
      discardFiles();
      return res.status(400).json({ success: false, message: "The uploaded image content is invalid." });
    }

    // Preserve the generic controller's main-image convention and expose gallery files separately.
    req.file = req.files?.image?.[0];
    req.galleryImageFiles = req.files?.galleryImages || [];
    return next();
  });
};

// Convert a stored image file into the public URL saved in the database.
const getImageUrl = (file) =>
  file ? `${imageUrlPrefix}${file.filename}` : null;

// Safely delete an image when a record is removed or replaced.
const removeImage = (imageUrl) => {
  if (typeof imageUrl !== "string" || !imageUrl.startsWith(imageUrlPrefix))
    return;

  // Extract only the filename after the known URL prefix.
  const filename = imageUrl.slice(imageUrlPrefix.length);
  if (!filename || path.basename(filename) !== filename) return;

  // Resolve the path and reject traversal outside the upload directory.
  const imagePath = path.resolve(imageDirectory, filename);
  if (!imagePath.startsWith(`${imageDirectory}${path.sep}`)) return;

  try {
    // Remove the file; a missing file is already in the desired final state.
    fs.unlinkSync(imagePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      void logError("ImageFileCleanup", error);
    }
  }
};

// Convert a stored video file into the public URL saved in the database.
const getVideoUrl = (file) =>
  file ? `${videoUrlPrefix}${file.filename}` : null;
const getSiteVideoUrl = (file) =>
  file ? `${siteVideoUrlPrefix}${file.filename}` : null;
const getFontUrl = (file) => file ? `${fontUrlPrefix}${file.filename}` : null;
const removeFont = (fontUrl) => {
  if (typeof fontUrl !== "string" || !fontUrl.startsWith(fontUrlPrefix)) return;
  const filename = fontUrl.slice(fontUrlPrefix.length);
  if (!filename || path.basename(filename) !== filename) return;
  const fontPath = path.resolve(fontDirectory, filename);
  if (!fontPath.startsWith(`${fontDirectory}${path.sep}`)) return;
  try { fs.unlinkSync(fontPath); }
  catch (error) { if (error.code !== "ENOENT") void logError("FontFileCleanup", error); }
};

// Safely delete a machine video by its stored public URL.
const removeVideo = (videoUrl) => {
  if (typeof videoUrl !== "string" || !videoUrl.startsWith(videoUrlPrefix)) return;

  // Extract and validate only the basename supplied by the application.
  const filename = videoUrl.slice(videoUrlPrefix.length);
  if (!filename || path.basename(filename) !== filename) return;

  // Resolve the final path and block directory traversal.
  const videoPath = path.resolve(videoDirectory, filename);
  if (!videoPath.startsWith(`${videoDirectory}${path.sep}`)) return;

  try {
    // Remove the video while ignoring an already-removed file.
    fs.unlinkSync(videoPath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      void logError("VideoFileCleanup", error);
    }
  }
};

module.exports = {
  uploadImage,
  uploadDistributionPartnerMedia,
  uploadMachineMedia,
  uploadSiteVideo,
  MAX_IMAGE_FILE_SIZE,
  MAX_VIDEO_FILE_SIZE,
  getImageUrl,
  getVideoUrl,
  getSiteVideoUrl,
  uploadFont,
  getFontUrl,
  removeFont,
  removeImage,
  removeVideo,
};
