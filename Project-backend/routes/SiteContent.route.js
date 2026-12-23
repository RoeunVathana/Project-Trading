const { SiteContent } = require('../models');
const Authorization = require('../middlewares/Authorization');
const { requirePermission, hasPermission } = Authorization;
const { uploadImage, uploadSiteVideo, uploadFont, getImageUrl, getSiteVideoUrl, getFontUrl, removeFont } = require('../utils/Upload');
const { randomUUID } = require('node:crypto');

const validPageScope = (scope) => typeof scope === 'string' && scope.length <= 500
  && scope.startsWith('/') && !scope.startsWith('//') && !scope.startsWith('/dashboard')
  && !scope.includes('\\');

const validUrl = (value, kind) => {
  if (value.startsWith('/')) {
    if (value.startsWith('//') || value.includes('\\')) return false;
    return new URL(value, 'https://site.invalid').origin === 'https://site.invalid';
  }
  if (kind === 'link' && (value.startsWith('#') || value.startsWith('?'))) return true;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol)
      || kind === 'link' && ['mailto:', 'tel:'].includes(url.protocol);
  } catch { return false; }
};

const fontValue = (input) => {
  let font;
  try { font = typeof input === 'string' ? JSON.parse(input) : input; }
  catch { return null; }
  if (!font || typeof font !== 'object' || Array.isArray(font)
    || typeof font.name !== 'string' || !font.name.trim() || font.name.trim().length > 80
    || typeof font.url !== 'string' || !/^\/site-font\/[a-f0-9-]+\.(woff2?|ttf|otf)$/i.test(font.url)) return null;
  return JSON.stringify({ name: font.name.trim(), url: font.url });
};

const sectionValue = (input) => {
  let section;
  try { section = typeof input === 'string' ? JSON.parse(input) : input; }
  catch { return null; }
  if (!section || typeof section !== 'object' || Array.isArray(section)
    || !['text', 'image', 'link'].includes(section.type)
    || typeof section.title !== 'string' || section.title.length > 160
    || typeof section.body !== 'string' || section.body.length > 4000
    || typeof section.imageUrl !== 'string' || section.imageUrl.length > 2000
    || typeof section.linkUrl !== 'string' || section.linkUrl.length > 2000
    || typeof section.linkLabel !== 'string' || section.linkLabel.length > 100
    || !section.title.trim() && !section.body.trim()
    || section.type === 'image' && !validUrl(section.imageUrl, 'image')
    || section.type === 'link' && (!validUrl(section.linkUrl, 'link') || !section.linkLabel.trim())) return null;
  return JSON.stringify({ type: section.type, title: section.title.trim(), body: section.body.trim(),
    imageUrl: section.type === 'image' ? section.imageUrl.trim() : '',
    linkUrl: section.type === 'link' ? section.linkUrl.trim() : '',
    linkLabel: section.type === 'link' ? section.linkLabel.trim() : '' });
};

module.exports = (app) => {
  app.post('/api/site-content/section', Authorization, requirePermission('sitecontent', 'create'), async (req, res, next) => {
    try {
      const { scope, language } = req.body || {};
      const value = sectionValue(req.body?.value);
      if (!validPageScope(scope) || !['en', 'km'].includes(language) || !value) {
        return res.status(400).json({ success: false, message: 'Invalid custom section.' });
      }
      const record = await SiteContent.create({ scope, contentKey: `section:${randomUUID()}`,
        language, kind: 'section', value });
      return res.status(201).json({ success: true, data: record });
    } catch (error) { return next(error); }
  });
  app.post('/api/site-content/image', Authorization, (req, res, next) => {
    if (hasPermission(req.user, 'sitecontent', 'create') || hasPermission(req.user, 'sitecontent', 'update')) return next();
    return res.status(403).json({ success: false, message: 'You do not have permission to upload site content images.' });
  }, uploadImage, (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'Choose an image.' });
    return res.json({ success: true, data: { url: getImageUrl(req.file) } });
  });
  app.post('/api/site-content/video', Authorization, (req, res, next) => {
    if (hasPermission(req.user, 'sitecontent', 'create') || hasPermission(req.user, 'sitecontent', 'update')) return next();
    return res.status(403).json({ success: false, message: 'You do not have permission to upload site videos.' });
  }, uploadSiteVideo, (req, res) => {
    if (!req.videoFile) return res.status(400).json({ success: false, message: 'Choose a video.' });
    return res.json({ success: true, data: { url: getSiteVideoUrl(req.videoFile) } });
  });
  app.post('/api/site-content/font', Authorization, requirePermission('sitecontent', 'create'), uploadFont, async (req, res, next) => {
    try {
      const name = String(req.body?.name || '').trim();
      if (!req.file || !name || name.length > 80) {
        if (req.file) removeFont(getFontUrl(req.file));
        return res.status(400).json({ success: false, message: 'Choose a font file and enter a name up to 80 characters.' });
      }
      const font = fontValue({ name, url: getFontUrl(req.file) });
      const record = await SiteContent.create({ scope: 'global', contentKey: `font:${randomUUID()}`,
        language: 'all', kind: 'font', value: font });
      return res.status(201).json({ success: true, data: record });
    } catch (error) {
      if (req.file) removeFont(getFontUrl(req.file));
      return next(error);
    }
  });
  app.put('/api/site-content/font/:id', Authorization, requirePermission('sitecontent', 'update'), uploadFont, async (req, res, next) => {
    try {
      const record = await SiteContent.findByPk(req.params.id);
      const current = record?.kind === 'font' && record.scope === 'global' && record.language === 'all'
        ? JSON.parse(record.value) : null;
      if (!current) {
        if (req.file) removeFont(getFontUrl(req.file));
        return res.status(404).json({ success: false, message: 'Font not found.' });
      }
      const name = String(req.body?.name || current.name).trim();
      const value = fontValue({ name, url: req.file ? getFontUrl(req.file) : current.url });
      if (!value) {
        if (req.file) removeFont(getFontUrl(req.file));
        return res.status(400).json({ success: false, message: 'Enter a font name up to 80 characters.' });
      }
      const previousUrl = current.url;
      await record.update({ value });
      if (req.file && previousUrl !== getFontUrl(req.file)) removeFont(previousUrl);
      return res.json({ success: true, data: record });
    } catch (error) {
      if (req.file) removeFont(getFontUrl(req.file));
      return next(error);
    }
  });
  app.get('/api/site-content', async (_req, res, next) => {
    try {
      const records = await SiteContent.findAll({ order: [['id', 'ASC']] });
      return res.json({ success: true, data: records });
    } catch (error) { return next(error); }
  });

  app.put('/api/site-content', Authorization, requirePermission('sitecontent', 'update'), async (req, res, next) => {
    try {
      const { scope, contentKey, language, kind, value } = req.body || {};
      if (typeof scope !== 'string' || !scope || scope.length > 500
        || typeof contentKey !== 'string' || !contentKey || contentKey.length > 1000
        || !['all', 'en', 'km'].includes(language)
        || !['text', 'image', 'media', 'link', 'attribute', 'style', 'setting', 'metadata', 'section', 'visibility', 'font'].includes(kind)
        || typeof value !== 'string' || value.length > 20000) {
        return res.status(400).json({ success: false, message: 'Invalid site content.' });
      }
      const validScope = ['global', 'navbar', 'footer'].includes(scope) || validPageScope(scope);
      const pathKey = '(?:root|\\d+(?:\\.\\d+)*)';
      const sourceKey = '(?:![0-9a-f]{8})?';
      const heroMediaMatch = /^hero:([0-2]):(video|cover)$/.exec(contentKey);
      const isHeroMedia = Boolean(heroMediaMatch && scope === '/' && language === 'all'
        && kind === (heroMediaMatch[2] === 'video' ? 'media' : 'image'));
      const validKey = isHeroMedia || (kind === 'font' ? /^font:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(contentKey)
        : kind === 'section' ? /^section:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(contentKey)
        : kind === 'visibility' ? new RegExp(`^${pathKey}@hidden${sourceKey}$`).test(contentKey)
        : kind === 'setting' ? ['fontFamily', 'baseSize'].includes(contentKey)
        : kind === 'metadata' ? ['title', 'description', 'ogImage'].includes(contentKey)
        : kind === 'text' ? new RegExp(`^${pathKey}#text\\d+${sourceKey}$`).test(contentKey)
          : kind === 'image' ? new RegExp(`^${pathKey}@(src|poster|style:backgroundImage|pseudo:(before|after):backgroundImage|var:--[a-zA-Z0-9-]+)${sourceKey}$`).test(contentKey)
            : kind === 'media' ? new RegExp(`^${pathKey}@src${sourceKey}$`).test(contentKey)
            : kind === 'link' ? new RegExp(`^${pathKey}@href${sourceKey}$`).test(contentKey)
              : kind === 'attribute' ? new RegExp(`^${pathKey}@(alt|title|placeholder|aria-label)${sourceKey}$`).test(contentKey)
              : new RegExp(`^${pathKey}@style:(fontSize|fontWeight|color)${sourceKey}$`).test(contentKey));
      if (!validScope || !validKey || (scope === 'global') !== (kind === 'setting' || kind === 'font')) {
        return res.status(400).json({ success: false, message: 'Invalid content location.' });
      }
      if (kind === 'font' && (scope !== 'global' || language !== 'all' || !fontValue(value))) {
        return res.status(400).json({ success: false, message: 'Invalid font.' });
      }
      if (kind === 'section' && (!validPageScope(scope) || !['en', 'km'].includes(language)
        || !sectionValue(value))) {
        return res.status(400).json({ success: false, message: 'Invalid custom section.' });
      }
      if (kind === 'visibility' && (language !== 'all' || value !== 'true')) {
        return res.status(400).json({ success: false, message: 'Invalid visibility edit.' });
      }
      if (kind === 'metadata' && (!scope.startsWith('/') || ['title', 'description'].includes(contentKey) && language === 'all'
        || contentKey === 'ogImage' && language !== 'all'
        || contentKey === 'title' && (!value.trim() || value.length > 300)
        || contentKey === 'description' && value.length > 2000)) {
        return res.status(400).json({ success: false, message: 'Invalid page details.' });
      }
      if (['image', 'media', 'link'].includes(kind) && !(isHeroMedia && value === '') && !validUrl(value, kind)) {
        return res.status(400).json({ success: false, message: 'Enter a safe web or site URL.' });
      }
      if (kind === 'metadata' && contentKey === 'ogImage' && !validUrl(value, 'image')) {
        return res.status(400).json({ success: false, message: 'Enter a safe cover image URL.' });
      }
      if (kind === 'style' && !(/^fontSize$/.test(contentKey.split('@style:').at(-1)) && /^\d{1,3}(\.\d)?px$/.test(value) && parseFloat(value) >= 8 && parseFloat(value) <= 120
        || /^fontWeight$/.test(contentKey.split('@style:').at(-1)) && /^(400|500|600|700|800)$/.test(value)
        || /^color$/.test(contentKey.split('@style:').at(-1)) && /^#[0-9a-f]{6}$/i.test(value))) {
        return res.status(400).json({ success: false, message: 'Invalid text style.' });
      }
      if (kind === 'setting' && (scope !== 'global' || !['fontFamily', 'baseSize'].includes(contentKey)
        || contentKey === 'fontFamily' && !['system', 'serif', 'inter', 'khmer'].includes(value)
          && !/^custom:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
        || contentKey === 'baseSize' && !/^(1[2-9]|2[0-4])$/.test(value))) {
        return res.status(400).json({ success: false, message: 'Invalid typography setting.' });
      }
      if (kind === 'setting' && contentKey === 'fontFamily' && value.startsWith('custom:')) {
        const font = await SiteContent.findOne({ where: { scope: 'global', contentKey: `font:${value.slice('custom:'.length)}`, language: 'all', kind: 'font' } });
        if (!font || !fontValue(font.value)) return res.status(400).json({ success: false, message: 'Choose an uploaded font.' });
      }
      if (kind === 'section') {
        const record = await SiteContent.findOne({ where: { scope, contentKey, language } });
        if (!record || record.kind !== 'section') {
          return res.status(404).json({ success: false, message: 'Custom section not found.' });
        }
        await record.update({ value: sectionValue(value) });
        return res.json({ success: true, data: record });
      }
      const [record, created] = await SiteContent.findOrCreate({
        where: { scope, contentKey, language },
        defaults: { kind, value },
      });
      if (!created) await record.update({ kind, value });
      return res.json({ success: true, data: record });
    } catch (error) { return next(error); }
  });

  app.delete('/api/site-content/:id', Authorization, requirePermission('sitecontent', 'delete'), async (req, res, next) => {
    try {
      const record = await SiteContent.findByPk(req.params.id);
      if (!record) return res.status(404).json({ success: false, message: 'Content edit not found.' });
      if (record.kind === 'font') {
        const fontId = record.contentKey.slice('font:'.length);
        const selections = await SiteContent.findAll({ where: { scope: 'global', contentKey: 'fontFamily' } });
        await Promise.all(selections.filter((item) => item.value === `custom:${fontId}`)
          .map((item) => item.destroy()));
      }
      const fontUrl = record.kind === 'font' ? (() => { try { return JSON.parse(record.value).url; } catch { return null; } })() : null;
      await record.destroy();
      if (fontUrl) removeFont(fontUrl);
      return res.json({ success: true });
    } catch (error) { return next(error); }
  });
};
