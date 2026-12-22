// Hash passwords and compare login credentials securely.
const bcrypt = require("bcryptjs");
// Sign access tokens after successful authentication.
const jwt = require("jsonwebtoken");
// Build case-insensitive username/email queries.
const { Op, col, fn, where } = require("sequelize");
// Load the user database model.
const { User } = require("../models");
// Return consistent errors from user operations.
const { logError } = require("../middlewares/LogError");
// Convert and remove uploaded profile images.
const { getImageUrl, removeImage } = require("../utils/Upload");
// Validate passwords against the current account policy.
const { validatePassword } = require("../utils/passwordPolicy");
// Normalize the permission list stored on a user.
const { normalizePermissions } = require("../middlewares/Authorization");
const firebaseAuth = require("../utils/firebaseAuth");

// Roles accepted by registration and staff management.
const USER_ROLES = ["admin", "staff"];
// Use a real bcrypt hash for unknown users to reduce timing differences at login.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("not-a-real-password", 12);

// discardUploadedImage handles the related request, database action, or validation state.
const discardUploadedImage = (req) => {
  if (req.file) removeImage(getImageUrl(req.file));
};

// publicUser contains a reusable backend process for this feature.
const publicUser = (user) => ({
  id: user.id,
  name: user.username,
  username: user.username,
  email: user.email,
  profileImage: user.profileImage,
  role: user.role || "staff",
  permissions: normalizePermissions(user.permissions),
});

// createAccessToken handles the related request, database action, or validation state.
const createAccessToken = (user) => {
  const secret = process.env.TOKEN_SECRET;
  if (!secret) {
    throw new Error("TOKEN_SECRET is not configured.");
  }

  return jwt.sign(
    { username: user.username, email: user.email, role: user.role },
    secret,
    {
      subject: String(user.id),
      algorithm: "HS256",
      expiresIn: process.env.TOKEN_EXPIRES_IN || "1d",
    },
  );
};

// parseUserId converts or prepares input for the next backend process step.
const parseUserId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// parseUserPayload converts or prepares input for the next backend process step.
const parseUserPayload = (body, { requirePassword = false, allowEmpty = false } = {}) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  const values = {};
  const hasUsername = Object.prototype.hasOwnProperty.call(body, "username") || Object.prototype.hasOwnProperty.call(body, "name");
  const usernameValue = body.username ?? body.name;

  if (hasUsername) {
    if (typeof usernameValue !== "string" || !usernameValue.trim()) {
      return { error: "name or username is required." };
    }
    const username = usernameValue.trim().toLowerCase();
    if (username.length > 100) return { error: "name cannot exceed 100 characters." };
    values.username = username;
  }

  if (Object.prototype.hasOwnProperty.call(body, "email")) {
    if (typeof body.email !== "string" || !body.email.trim()) {
      return { error: "A valid email is required." };
    }
    const email = body.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: "A valid email is required." };
    }
    if (email.length > 254) return { error: "email cannot exceed 254 characters." };
    values.email = email;
  }

  if (Object.prototype.hasOwnProperty.call(body, "password")) {
    const passwordError = validatePassword(body.password, {
      username: usernameValue,
      email: body.email,
    });
    if (passwordError) return { error: passwordError };
    values.password = body.password;
  } else if (requirePassword) {
    return { error: validatePassword("") };
  }

  if (Object.prototype.hasOwnProperty.call(body, "role")) {
    if (typeof body.role !== "string" || !USER_ROLES.includes(body.role.trim().toLowerCase())) {
      return { error: "role must be either admin or staff." };
    }
    values.role = body.role.trim().toLowerCase();
  }

  if (Object.prototype.hasOwnProperty.call(body, "permissions")) {
    const permissions = normalizePermissions(body.permissions);
    if (!Array.isArray(body.permissions) && typeof body.permissions !== "string") {
      return { error: "permissions must be an array." };
    }
    values.permissions = permissions;
  }

  if (Object.keys(values).length === 0 && !allowEmpty) {
    return { error: "Provide at least one supported user field." };
  }

  return { values };
};

// findDuplicateUser contains a reusable backend process for this feature.
const findDuplicateUser = async (values, ignoredId) => {
  const duplicateChecks = [];
  if (values.username) duplicateChecks.push(where(fn("LOWER", col("username")), values.username));
  if (values.email) duplicateChecks.push(where(fn("LOWER", col("email")), values.email));
  if (!duplicateChecks.length) return null;

  const duplicateWhere = { [Op.or]: duplicateChecks };
  if (ignoredId) duplicateWhere.id = { [Op.ne]: ignoredId };
  return User.findOne({ where: duplicateWhere });
};

// register handles the related request, database action, or validation state.
const register = async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object.",
      });
    }

    const isBootstrapRegistration = !req.user && (await User.count()) === 0;
    if (!req.user && !isBootstrapRegistration) {
      discardUploadedImage(req);
      return res.status(403).json({
        success: false,
        message: "Public registration is closed. Ask an administrator to create your account.",
      });
    }

    const usernameValue = body.username ?? body.name;
    const emailValue = body.email;
    const password = body.password;

    if (typeof usernameValue !== "string" || !usernameValue.trim()) {
      discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: "name or username is required.",
      });
    }
    if (typeof emailValue !== "string" || !emailValue.trim()) {
      discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: "A valid email is required.",
      });
    }
    const passwordError = validatePassword(password, {
      username: usernameValue,
      email: emailValue,
    });
    if (passwordError) {
      discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const username = usernameValue.trim().toLowerCase();
    const email = emailValue.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: "A valid email is required.",
      });
    }
    if (username.length > 100 || email.length > 254) {
      discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: "name or email is too long.",
      });
    }

    const requestedRole = isBootstrapRegistration ? "admin" : (body.role || "staff");
    if (typeof requestedRole !== "string" || !USER_ROLES.includes(requestedRole.trim().toLowerCase())) {
      discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: "role must be either admin or staff.",
      });
    }

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [
          where(fn("LOWER", col("username")), username),
          where(fn("LOWER", col("email")), email),
        ],
      },
    });
    if (existingUser) {
      discardUploadedImage(req);
      return res.status(409).json({
        success: false,
        message: "That name or email is already registered.",
      });
    }

    // The User model hashes password changes in its beforeSave hook.
    const user = await User.create({
      username,
      email,
      password,
      role: requestedRole.trim().toLowerCase(),
      permissions: normalizePermissions(body.permissions),
      profileImage: req.file ? getImageUrl(req.file) : null,
    });
    return res.status(201).json({
      success: true,
      message: "Account created.",
      data: publicUser(user),
    });
  } catch (error) {
    discardUploadedImage(req);
    if (error.name === "SequelizeUniqueConstraintError") {
      await logError("UserRegister", error);
      return res.status(409).json({
        success: false,
        message: "That name or email is already registered.",
      });
    }
    return logError("UserRegister", error, res, "Unable to create the account.");
  }
};

// login handles the related request, database action, or validation state.
const login = async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object.",
      });
    }

    const identifierValue =
      body.identifier ?? body.login ?? body.name ?? body.username ?? body.email;
    const password = body.password;
    if (typeof identifierValue !== "string" || !identifierValue.trim()) {
      return res.status(400).json({
        success: false,
        message: "Enter your name or email.",
      });
    }
    if (typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "password is required.",
      });
    }

    const identifier = identifierValue.trim().toLowerCase();
    if (identifier.length > 254 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(401).json({
        success: false,
        message: "Invalid name/email or password.",
      });
    }
    const user = await User.findOne({
      where: {
        [Op.or]: [
          where(fn("LOWER", col("username")), identifier),
          where(fn("LOWER", col("email")), identifier),
        ],
      },
    });

    const passwordMatches = await bcrypt.compare(
      password,
      user?.password || DUMMY_PASSWORD_HASH,
    );
    if (!user || !passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid name/email or password.",
      });
    }

    const token = createAccessToken(user);
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: { token, user: publicUser(user) },
    });
  } catch (error) {
    return logError("UserLogin", error, res, "Unable to log in.");
  }
};

// Exchange a verified Firebase Google sign-in for the existing dashboard session.
const googleLogin = async (req, res) => {
  const idToken = req.body?.idToken;
  if (typeof idToken !== 'string' || !idToken || idToken.length > 8192) {
    return res.status(400).json({ success: false, message: 'A Firebase ID token is required.' });
  }
  if (!process.env.FIREBASE_PROJECT_ID?.trim()) {
    return res.status(503).json({ success: false, message: 'Google sign-in is not configured on the server.' });
  }

  let claims;
  try {
    claims = await firebaseAuth.verifyFirebaseIdToken(idToken);
  } catch (error) {
    if (['FIREBASE_NOT_CONFIGURED', 'app/invalid-credential', 'auth/invalid-credential'].includes(error.code)) {
      return res.status(503).json({ success: false, message: 'Google sign-in is not configured on the server.' });
    }
    return res.status(401).json({ success: false, message: 'Google sign-in could not be verified.' });
  }

  const email = firebaseAuth.verifiedGoogleEmail(claims);
  if (!email) {
    return res.status(401).json({ success: false, message: 'Use a verified Google account to sign in.' });
  }

  try {
    const user = await User.findOne({ where: where(fn('LOWER', col('email')), email) });
    if (!user) {
      return res.status(403).json({
        success: false,
        message: 'This Google account does not have dashboard access. Ask an administrator to add its email.',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: { token: createAccessToken(user), user: publicUser(user) },
    });
  } catch (error) {
    return logError('UserGoogleLogin', error, res, 'Unable to sign in with Google.');
  }
};

// getCurrentUser loads or reads the data required by the next process step.
const getCurrentUser = async (req, res) => {
  try {
    const userId = Number(req.user?.sub);
    if (!Number.isSafeInteger(userId) || userId < 1) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    return logError("UserProfile", error, res, "Unable to retrieve the user.");
  }
};

// getUsers loads or reads the data required by the next process step.
const getUsers = async (_req, res) => {
  try {
    const users = await User.findAll({
      attributes: ["id", "username", "email", "profileImage", "role", "permissions"],
      order: [["id", "DESC"]],
    });
    return res.status(200).json({ success: true, data: users.map(publicUser) });
  } catch (error) {
    return logError("UserList", error, res, "Unable to retrieve users.");
  }
};

// updateUser handles the related request, database action, or validation state.
const updateUser = async (req, res) => {
  let imageSaved = false;
  try {
    const id = parseUserId(req.params.id);
    if (!id) {
      discardUploadedImage(req);
      return res.status(400).json({ success: false, message: "User id must be a positive integer." });
    }

    const { values = {}, error } = parseUserPayload(req.body || {}, { allowEmpty: Boolean(req.file) });
    if (error) {
      discardUploadedImage(req);
      return res.status(400).json({ success: false, message: error });
    }

    const user = await User.findByPk(id);
    if (!user) {
      discardUploadedImage(req);
      return res.status(404).json({ success: false, message: "User not found." });
    }

    // Enforce the password policy again when an existing password changes.
    if (values.password) {
      const passwordError = validatePassword(values.password, {
        username: values.username || user.username,
        email: values.email || user.email,
      });
      if (passwordError) {
        discardUploadedImage(req);
        return res.status(400).json({ success: false, message: passwordError });
      }
    }

    if (user.role === "admin" && values.role === "staff") {
      const adminCount = await User.count({ where: { role: "admin" } });
      if (adminCount <= 1) {
        discardUploadedImage(req);
        return res.status(409).json({
          success: false,
          message: "The last administrator cannot be changed to staff.",
        });
      }
    }

    const duplicate = await findDuplicateUser(values, id);
    if (duplicate) {
      discardUploadedImage(req);
      return res.status(409).json({ success: false, message: "That name or email is already registered." });
    }

    const previousImage = user.profileImage;
    if (req.file) values.profileImage = getImageUrl(req.file);
    await user.update(values);
    imageSaved = true;
    if (previousImage && previousImage !== user.profileImage) removeImage(previousImage);

    return res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    if (!imageSaved) discardUploadedImage(req);
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ success: false, message: "That name or email is already registered." });
    }
    return logError("UserUpdate", error, res, "Unable to update the user.");
  }
};

// deleteUser handles the related request, database action, or validation state.
const deleteUser = async (req, res) => {
  try {
    const id = parseUserId(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: "User id must be a positive integer." });
    }
    if (String(req.user?.sub) === String(id)) {
      return res.status(409).json({ success: false, message: "You cannot delete the account you are currently using." });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    if (user.role === "admin") {
      const adminCount = await User.count({ where: { role: "admin" } });
      if (adminCount <= 1) {
        return res.status(409).json({
          success: false,
          message: "The last administrator cannot be deleted.",
        });
      }
    }

    await user.destroy();
    removeImage(user.profileImage);
    return res.status(200).json({ success: true, message: "User deleted." });
  } catch (error) {
    return logError("UserDelete", error, res, "Unable to delete the user.");
  }
};

// updateCurrentUser handles the related request, database action, or validation state.
const updateCurrentUser = async (req, res) => {
  req.params.id = req.user?.sub;
  if (req.body && typeof req.body === "object" && !Array.isArray(req.body)) {
    const safeBody = { ...req.body };
    delete safeBody.role;
    delete safeBody.permissions;
    req.body = safeBody;
  }
  return updateUser(req, res);
};

module.exports = {
  register,
  login,
  googleLogin,
  getCurrentUser,
  getUsers,
  updateUser,
  updateCurrentUser,
  deleteUser,
};
