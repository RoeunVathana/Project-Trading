const test = require('node:test');
const assert = require('node:assert/strict');
const { SiteContent } = require('../models');
const registerSiteContentRoutes = require('../routes/SiteContent.route');

let saveHandler;
registerSiteContentRoutes({
  get() {}, post() {}, delete() {},
  put(_path, ...handlers) { saveHandler = handlers.at(-1); },
});

const response = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});
const save = async (body) => {
  const res = response();
  await saveHandler({ body }, res, (error) => { throw error; });
  return res;
};

test('accepts a source-specific cover image edit', async (t) => {
  t.mock.method(SiteContent, 'findOrCreate', async () => [{ id: 1 }, true]);
  const res = await save({
    scope: '/',
    contentKey: '0.1@var:--smart-energy-hero-image!deadbeef',
    language: 'all', kind: 'image', value: '/image/cover.jpg',
  });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
});

test('rejects unsafe URLs and malformed content locations', async () => {
  const base = { scope: '/', contentKey: '0.1@src!deadbeef', language: 'all', kind: 'image' };
  assert.equal((await save({ ...base, value: 'javascript:alert(1)' })).statusCode, 400);
  assert.equal((await save({ ...base, value: '/\\evil.example/cover.jpg' })).statusCode, 400);
  assert.equal((await save({ ...base, contentKey: '0.1@unknown!deadbeef', value: '/image/cover.jpg' })).statusCode, 400);
});

test('accepts source-specific text on a public detail route', async (t) => {
  t.mock.method(SiteContent, 'findOrCreate', async () => [{ id: 2 }, true]);
  const res = await save({
    scope: '/product-huawei/smart-energy-controller',
    contentKey: '0.1.2#text0!1234abcd',
    language: 'km', kind: 'text', value: 'ចំណងជើង',
  });
  assert.equal(res.statusCode, 200);
});

test('validates page titles and social cover images', async (t) => {
  t.mock.method(SiteContent, 'findOrCreate', async () => [{ id: 3 }, true]);
  const title = await save({ scope: '/about', contentKey: 'title', language: 'en', kind: 'metadata', value: 'About SchneiTec' });
  assert.equal(title.statusCode, 200);
  const image = await save({ scope: '/about', contentKey: 'ogImage', language: 'all', kind: 'metadata', value: '/image/cover.jpg' });
  assert.equal(image.statusCode, 200);
  const unsafe = await save({ scope: '/about', contentKey: 'ogImage', language: 'all', kind: 'metadata', value: 'javascript:alert(1)' });
  assert.equal(unsafe.statusCode, 400);
});
