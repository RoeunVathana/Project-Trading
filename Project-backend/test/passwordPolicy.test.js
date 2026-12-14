// Use Node's test helpers to verify the password security policy.
const assert = require("node:assert/strict");
// Register test cases with Node's built-in test runner.
const test = require("node:test");
// Test the same validator used by registration and profile updates.
const { validatePassword } = require("../utils/passwordPolicy");

// Passwords must meet the minimum Unicode character count.
test("requires at least 15 Unicode characters", () => {
  assert.match(validatePassword("short password"), /at least 15 characters/);
  assert.match(validatePassword("🙂".repeat(14)), /at least 15 characters/);
});

// A long memorable passphrase is accepted without forced character classes.
test("accepts a long passphrase without character composition rules", () => {
  assert.equal(validatePassword("a long memorable passphrase"), null);
});

// Common, account-based, and repeated passwords are rejected.
test("rejects common and repeated passwords", () => {
  assert.match(validatePassword("passwordpassword"), /less common/);
  assert.match(validatePassword("aaaaaaaaaaaaaaa"), /less common/);
  assert.match(
    validatePassword("admin@example.com", { username: "admin", email: "admin@example.com" }),
    /less common/,
  );
});

// Passwords exceeding bcrypt's UTF-8 byte limit are rejected.
test("rejects passwords bcrypt would truncate", () => {
  assert.match(validatePassword("🙂".repeat(19)), /72 bytes/);
});
