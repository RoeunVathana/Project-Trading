// Use Node's test helpers to verify authorization behavior.
const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const {
  hasPermission,
  normalizePermissions,
  verifyAccessToken,
  PERMISSION_RESOURCES,
} = require("../middlewares/Authorization");

// Permission input should be normalized and invalid actions removed.
test("normalizes and filters dashboard permissions", () => {
  assert.deepEqual(
    normalizePermissions([" Machines:View ", "invalid:action", "machines:view"]),
    ["machines:view"],
  );
  assert.equal(hasPermission({ role: "staff", permissions: ["machines:view"] }, "machines", "view"), true);
  assert.equal(hasPermission({ role: "staff", permissions: [] }, "machines", "delete"), false);
  assert.equal(hasPermission({ role: "admin", permissions: [] }, "inquiries", "delete"), true);
});

// Admin accounts can manage every resource protected by dashboard permissions.
test("allows admins to create, update, and delete every managed resource", () => {
  const admin = { role: "admin", permissions: [] };
  for (const resource of PERMISSION_RESOURCES) {
    for (const action of ["create", "update", "delete"]) {
      assert.equal(hasPermission(admin, resource, action), true, `${resource}:${action}`);
    }
  }
});

// Access tokens must use the algorithm accepted by the application.
test("accepts only HS256 access tokens", () => {
  const secret = "test-secret";
  const validToken = jwt.sign({ sub: "1" }, secret, { algorithm: "HS256" });
  assert.equal(verifyAccessToken(validToken, secret).sub, "1");

  const disallowedToken = jwt.sign({ sub: "1" }, secret, { algorithm: "HS384" });
  assert.throws(() => verifyAccessToken(disallowedToken, secret), /invalid algorithm/i);
});
