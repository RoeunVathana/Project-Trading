const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const firebaseAuth = require('../utils/firebaseAuth');
const { googleLogin } = require('../controller/User.controller');

const response = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});
const request = (idToken = 'firebase-token') => ({ body: { idToken } });
const validClaims = {
  email: 'ADMIN@EXAMPLE.COM', email_verified: true,
  firebase: { sign_in_provider: 'google.com' },
};

test('rejects malformed tokens and missing Firebase configuration', async () => {
  const oldProject = process.env.FIREBASE_PROJECT_ID;
  try {
    delete process.env.FIREBASE_PROJECT_ID;
    const malformed = response();
    await googleLogin(request(''), malformed);
    assert.equal(malformed.statusCode, 400);
    const unconfigured = response();
    await googleLogin(request(), unconfigured);
    assert.equal(unconfigured.statusCode, 503);
  } finally {
    if (oldProject === undefined) delete process.env.FIREBASE_PROJECT_ID;
    else process.env.FIREBASE_PROJECT_ID = oldProject;
  }
});

test('requires a verified Google provider and an existing dashboard account', async (t) => {
  const oldProject = process.env.FIREBASE_PROJECT_ID;
  process.env.FIREBASE_PROJECT_ID = 'test-project';
  t.after(() => { if (oldProject === undefined) delete process.env.FIREBASE_PROJECT_ID; else process.env.FIREBASE_PROJECT_ID = oldProject; });
  const verify = t.mock.method(firebaseAuth, 'verifyFirebaseIdToken', async () => ({ ...validClaims, email_verified: false }));
  const unverified = response();
  await googleLogin(request(), unverified);
  assert.equal(unverified.statusCode, 401);
  verify.mock.mockImplementation(async () => ({ ...validClaims, firebase: { sign_in_provider: 'password' } }));
  const wrongProvider = response();
  await googleLogin(request(), wrongProvider);
  assert.equal(wrongProvider.statusCode, 401);
  verify.mock.mockImplementation(async () => validClaims);
  t.mock.method(User, 'findOne', async () => null);
  const unknown = response();
  await googleLogin(request(), unknown);
  assert.equal(unknown.statusCode, 403);
});

test('issues a dashboard token for an existing user matched by Google email', async (t) => {
  const oldProject = process.env.FIREBASE_PROJECT_ID;
  const oldSecret = process.env.TOKEN_SECRET;
  process.env.FIREBASE_PROJECT_ID = 'test-project';
  process.env.TOKEN_SECRET = 'test-only-secret-at-least-thirty-characters';
  t.after(() => {
    if (oldProject === undefined) delete process.env.FIREBASE_PROJECT_ID; else process.env.FIREBASE_PROJECT_ID = oldProject;
    if (oldSecret === undefined) delete process.env.TOKEN_SECRET; else process.env.TOKEN_SECRET = oldSecret;
  });
  t.mock.method(firebaseAuth, 'verifyFirebaseIdToken', async () => validClaims);
  const findUser = t.mock.method(User, 'findOne', async () => ({
    id: 7, username: 'admin', email: 'admin@example.com', role: 'admin', permissions: [], profileImage: null,
  }));
  const res = response();
  await googleLogin(request(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.user.email, 'admin@example.com');
  assert.equal(jwt.verify(res.body.data.token, process.env.TOKEN_SECRET, { algorithms: ['HS256'] }).sub, '7');
  assert.equal(firebaseAuth.verifiedGoogleEmail(validClaims), 'admin@example.com');
  assert.equal(findUser.mock.callCount(), 1);
});
