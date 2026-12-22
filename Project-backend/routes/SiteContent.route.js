const { SiteContent } = require('../models');
const Authorization = require('../middlewares/Authorization');
const { requirePermission } = Authorization;
const { uploadImage, getImageUrl } = require('../utils/Upload');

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

module.exports = (app) => {
  app.post('/api/site-content/image', Authorization, requirePermission('sitecontent', 'update'), uploadImage, (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'Choose an image.' });
    return res.json({ success: true, data: { url: getImageUrl(req.file) } });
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
        || !['text', 'image', 'media', 'link', 'attribute', 'style', 'setting', 'metadata'].includes(kind)
        || typeof value !== 'string' || value.length > 20000) {
        return res.status(400).json({ success: false, message: 'Invalid site content.' });
      }
      const validScope = ['global', 'navbar', 'footer'].includes(scope)
        || scope.startsWith('/') && !scope.startsWith('//') && !scope.startsWith('/dashboard');
      const pathKey = '(?:root|\\d+(?:\\.\\d+)*)';
      const sourceKey = '(?:![0-9a-f]{8})?';
      const validKey = kind === 'setting' ? ['fontFamily', 'baseSize'].includes(contentKey)
        : kind === 'metadata' ? ['title', 'description', 'ogImage'].includes(contentKey)
        : kind === 'text' ? new RegExp(`^${pathKey}#text\\d+${sourceKey}$`).test(contentKey)
          : kind === 'image' ? new RegExp(`^${pathKey}@(src|poster|style:backgroundImage|pseudo:(before|after):backgroundImage|var:--[a-zA-Z0-9-]+)${sourceKey}$`).test(contentKey)
            : kind === 'media' ? new RegExp(`^${pathKey}@src${sourceKey}$`).test(contentKey)
            : kind === 'link' ? new RegExp(`^${pathKey}@href${sourceKey}$`).test(contentKey)
              : kind === 'attribute' ? new RegExp(`^${pathKey}@(alt|title|placeholder|aria-label)${sourceKey}$`).test(contentKey)
                : new RegExp(`^${pathKey}@style:(fontSize|fontWeight)$`).test(contentKey);
      if (!validScope || !validKey || (scope === 'global') !== (kind === 'setting')) {
        return res.status(400).json({ success: false, message: 'Invalid content location.' });
      }
      if (kind === 'metadata' && (!scope.startsWith('/') || ['title', 'description'].includes(contentKey) && language === 'all'
        || contentKey === 'ogImage' && language !== 'all'
        || contentKey === 'title' && (!value.trim() || value.length > 300)
        || contentKey === 'description' && value.length > 2000)) {
        return res.status(400).json({ success: false, message: 'Invalid page details.' });
      }
      if (['image', 'media', 'link'].includes(kind) && !validUrl(value, kind)) {
        return res.status(400).json({ success: false, message: 'Enter a safe web or site URL.' });
      }
      if (kind === 'metadata' && contentKey === 'ogImage' && !validUrl(value, 'image')) {
        return res.status(400).json({ success: false, message: 'Enter a safe cover image URL.' });
      }
      if (kind === 'style' && !(/^fontSize$/.test(contentKey.split('@style:').at(-1)) && /^\d{1,3}(\.\d)?px$/.test(value) && parseFloat(value) >= 8 && parseFloat(value) <= 120
        || /^fontWeight$/.test(contentKey.split('@style:').at(-1)) && /^(400|500|600|700|800)$/.test(value))) {
        return res.status(400).json({ success: false, message: 'Invalid font style.' });
      }
      if (kind === 'setting' && (scope !== 'global' || !['fontFamily', 'baseSize'].includes(contentKey)
        || contentKey === 'fontFamily' && !['system', 'serif', 'inter', 'khmer'].includes(value)
        || contentKey === 'baseSize' && !/^(1[2-9]|2[0-4])$/.test(value))) {
        return res.status(400).json({ success: false, message: 'Invalid typography setting.' });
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
      await record.destroy();
      return res.json({ success: true });
    } catch (error) { return next(error); }
  });
};
