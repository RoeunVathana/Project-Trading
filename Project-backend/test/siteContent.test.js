const test = require('node:test');
const assert = require('node:assert/strict');
const { SiteContent } = require('../models');
const registerSiteContentRoutes = require('../routes/SiteContent.route');

let saveHandler;
let createSectionHandler;
let uploadVideoHandler;
let deleteHandler;
registerSiteContentRoutes({
  get() {},
  post(path, ...handlers) {
    if (path === '/api/site-content/section') createSectionHandler = handlers.at(-1);
    if (path === '/api/site-content/video') uploadVideoHandler = handlers.at(-1);
  },
  delete(_path, ...handlers) { deleteHandler = handlers.at(-1); },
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

test('accepts an uploaded video override on a regular public page', async (t) => {
  t.mock.method(SiteContent, 'findOrCreate', async () => [{ id: 13 }, true]);
  const res = await save({
    scope: '/about',
    contentKey: '0.1@src!deadbeef',
    language: 'all', kind: 'media', value: '/site-video/demo.mp4',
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

test('creates, updates, and deletes a custom page section', async (t) => {
  const section = { type: 'link', title: 'Learn more', body: 'Explore our products',
    imageUrl: '', linkUrl: '/product', linkLabel: 'View products' };
  const record = { id: 9, kind: 'section', scope: '/', language: 'en',
    contentKey: 'section:123e4567-e89b-42d3-a456-426614174000', value: JSON.stringify(section),
    async update(next) { Object.assign(this, next); }, async destroy() { this.deleted = true; } };
  t.mock.method(SiteContent, 'create', async (input) => { Object.assign(record, input); return record; });
  t.mock.method(SiteContent, 'findOne', async () => record);
  t.mock.method(SiteContent, 'findByPk', async () => record);

  const created = response();
  await createSectionHandler({ body: { scope: '/', language: 'en', value: section } }, created, (error) => { throw error; });
  assert.equal(created.statusCode, 201);
  assert.equal(created.body.data.kind, 'section');
  assert.match(created.body.data.contentKey, /^section:[0-9a-f-]{36}$/);

  const updated = await save({ scope: '/', contentKey: record.contentKey, language: 'en',
    kind: 'section', value: JSON.stringify({ ...section, title: 'New heading' }) });
  assert.equal(updated.statusCode, 200);
  assert.equal(JSON.parse(record.value).title, 'New heading');

  const deleted = response();
  await deleteHandler({ params: { id: record.id } }, deleted, (error) => { throw error; });
  assert.equal(deleted.body.success, true);
  assert.equal(record.deleted, true);
});

test('rejects unsafe custom section links', async () => {
  const section = { type: 'link', title: 'Bad link', body: '', imageUrl: '',
    linkUrl: 'javascript:alert(1)', linkLabel: 'Click' };
  const res = response();
  await createSectionHandler({ body: { scope: '/', language: 'en', value: section } }, res, (error) => { throw error; });
  assert.equal(res.statusCode, 400);
});

test('allows a page element to be hidden with a validated visibility edit', async (t) => {
  t.mock.method(SiteContent, 'findOrCreate', async () => [{ id: 10 }, true]);
  const hidden = await save({ scope: '/', contentKey: '0.2@hidden', language: 'all',
    kind: 'visibility', value: 'true' });
  assert.equal(hidden.statusCode, 200);
  const invalid = await save({ scope: '/', contentKey: '0.2@hidden', language: 'all',
    kind: 'visibility', value: 'false' });
  assert.equal(invalid.statusCode, 400);
});

test('creates, updates, and removes home hero video and cover overrides', async (t) => {
  const record = { id: 12, async update(next) { Object.assign(this, next); } };
  t.mock.method(SiteContent, 'findOrCreate', async ({ defaults }) => {
    Object.assign(record, defaults);
    return [record, true];
  });
  const base = { scope: '/', language: 'all' };
  const video = await save({ ...base, contentKey: 'hero:0:video', kind: 'media', value: '/site-video/demo.mp4' });
  assert.equal(video.statusCode, 200);
  assert.equal(record.value, '/site-video/demo.mp4');
  const removedVideo = await save({ ...base, contentKey: 'hero:0:video', kind: 'media', value: '' });
  assert.equal(removedVideo.statusCode, 200);
  const cover = await save({ ...base, contentKey: 'hero:2:cover', kind: 'image', value: '/image/cover.jpg' });
  assert.equal(cover.statusCode, 200);
  const removedCover = await save({ ...base, contentKey: 'hero:2:cover', kind: 'image', value: '' });
  assert.equal(removedCover.statusCode, 200);
  assert.equal((await save({ ...base, contentKey: 'hero:3:video', kind: 'media', value: '/site-video/demo.mp4' })).statusCode, 400);
  assert.equal((await save({ ...base, contentKey: 'hero:0:video', kind: 'image', value: '/image/cover.jpg' })).statusCode, 400);
  assert.equal((await save({ ...base, language: 'km', contentKey: 'hero:0:video', kind: 'media', value: '' })).statusCode, 400);
  assert.equal((await save({ ...base, contentKey: 'hero:0:video', kind: 'media', value: 'javascript:alert(1)' })).statusCode, 400);
});

test('returns the uploaded website video URL', () => {
  const res = response();
  uploadVideoHandler({ videoFile: { filename: 'demo.mp4' } }, res);
  assert.equal(res.body.data.url, '/site-video/demo.mp4');
});
