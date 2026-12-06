const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const {
  hasPermission,
  normalizePermissions,
  verifyAccessToken,
} = require("../middlewares/Authorization");

test("normalizes and filters dashboard permissions", () => {
  assert.deepEqual(
    normalizePermissions([" Machines:View ", "invalid:action", "machines:view"]),
    ["machines:view"],
  );
  assert.equal(hasPermission({ role: "staff", permissions: ["machines:view"] }, "machines", "view"), true);
  assert.equal(hasPermission({ role: "staff", permissions: [] }, "machines", "delete"), false);
  assert.equal(hasPermission({ role: "admin", permissions: [] }, "inquiries", "delete"), true);
});

test("accepts only HS256 access tokens", () => {
  const secret = "test-secret";
  const validToken = jwt.sign({ sub: "1" }, secret, { algorithm: "HS256" });
  assert.equal(verifyAccessToken(validToken, secret).sub, "1");

  const disallowedToken = jwt.sign({ sub: "1" }, secret, { algorithm: "HS384" });
  assert.throws(() => verifyAccessToken(disallowedToken, secret), /invalid algorithm/i);
});
