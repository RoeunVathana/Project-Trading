const assert = require("node:assert/strict");
const test = require("node:test");
const { validatePassword } = require("../utils/passwordPolicy");

test("requires at least 15 Unicode characters", () => {
  assert.match(validatePassword("short password"), /at least 15 characters/);
  assert.match(validatePassword("🙂".repeat(14)), /at least 15 characters/);
});

test("accepts a long passphrase without character composition rules", () => {
  assert.equal(validatePassword("a long memorable passphrase"), null);
});

test("rejects common and repeated passwords", () => {
  assert.match(validatePassword("passwordpassword"), /less common/);
  assert.match(validatePassword("aaaaaaaaaaaaaaa"), /less common/);
  assert.match(
    validatePassword("admin@example.com", { username: "admin", email: "admin@example.com" }),
    /less common/,
  );
});

test("rejects passwords bcrypt would truncate", () => {
  assert.match(validatePassword("🙂".repeat(19)), /72 bytes/);
});
