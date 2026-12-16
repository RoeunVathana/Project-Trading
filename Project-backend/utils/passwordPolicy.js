// Password policy helpers keep account credentials strong and predictable.
const MIN_PASSWORD_LENGTH = 15;
const MAX_BCRYPT_BYTES = 72;

// Check the whole password against common and predictable choices.
const COMMON_PASSWORDS = new Set([
  "123456789012345",
  "adminadminadmin",
  "admin12345678901",
  "correcthorsebatterystaple",
  "letmeinletmeinletmein",
  "password123456789",
  "passwordpassword",
  "qwertyuiopasdfgh",
  "schneitectrading",
  "schneitectrading2026",
  "staff12345678901",
  "@password123"
]);

// validatePassword converts or prepares input for the next backend process step.
const validatePassword = (password, { username, email } = {}) => {
  if (typeof password !== "string" || Array.from(password).length < MIN_PASSWORD_LENGTH) {
    return `Password must contain at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    return `Password cannot exceed ${MAX_BCRYPT_BYTES} bytes when using bcrypt.`;
  }

  const normalized = password.normalize("NFKC").toLowerCase();
  const emailName = typeof email === "string" ? email.split("@")[0] : null;
  const accountIdentifiers = [username, email, emailName]
    .filter((value) => typeof value === "string")
    .map((value) => value.trim().normalize("NFKC").toLowerCase());
  if (
    COMMON_PASSWORDS.has(normalized) ||
    accountIdentifiers.includes(normalized) ||
    /^(.)\1{14,}$/u.test(normalized)
  ) {
    return "Choose a less common password or passphrase.";
  }

  return null;
};

module.exports = { MIN_PASSWORD_LENGTH, validatePassword };
