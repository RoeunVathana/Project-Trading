export const SITE_API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
export const SITE_CONTENT_SYNC_KEY = 'efs-site-content-updated';
let records = [];
let recordIndex = new Map();
let shiftedRecordIndex = new Map();
let loadPromise;
let previewDraft = null;
const recordIdentity = (scope, contentKey, language) => `${scope}\u0000${contentKey}\u0000${language}`;
const shiftedRecordIdentity = (scope, language, kind, token) => `${scope}\u0000${language}\u0000${kind}\u0000${token}`;
const splitPathKey = (contentKey) => {
  const marker = Math.min(...['#', '@'].map((character) => {
    const index = contentKey.indexOf(character);
    return index < 0 ? Infinity : index;
  }));
  if (!Number.isFinite(marker)) return null;
  const path = contentKey.slice(0, marker);
  const suffix = contentKey.slice(marker);
  return /^(?:root|\d+(?:\.\d+)*)$/.test(path) ? { path, suffix } : null;
};
const shiftedRecordToken = (kind, suffix) => {
  const textMatch = kind === 'text' && /^#text\d+!([0-9a-f]{8})$/i.exec(suffix);
  if (textMatch) return `!${textMatch[1].toLowerCase()}`;
  return /![0-9a-f]{8}$/i.test(suffix) ? suffix : null;
};
const textSources = new WeakMap();
const attributeSources = new WeakMap();
const fingerprint = (value) => {
  let hash = 2166136261;
  for (const character of String(value ?? '')) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
};

export const rememberTextSource = (node, value) => textSources.set(node, String(value ?? ''));
export const rememberAttributeSource = (element, attribute, value) => {
  const entries = attributeSources.get(element) || {};
  entries[attribute] = { source: String(value ?? ''), applied: entries[attribute]?.applied };
  attributeSources.set(element, entries);
};
export const rememberAppliedAttribute = (element, attribute, value) => {
  const entries = attributeSources.get(element) || {};
  entries[attribute] = { source: entries[attribute]?.source ?? element.getAttribute(attribute) ?? '', applied: value };
  attributeSources.set(element, entries);
};

export const siteContentEndpoint = `${SITE_API_BASE_URL}/api/site-content`;
export const siteRecords = () => records;
export const replaceSiteRecords = (next) => {
  records = Array.isArray(next) ? next : [];
  recordIndex = new Map(records.map((item) => [recordIdentity(item.scope, item.contentKey, item.language), item]));
  // Index stable source suffixes so a shifted DOM path checks only plausible matches.
  shiftedRecordIndex = new Map();
  records.forEach((record) => {
    const parsed = splitPathKey(record.contentKey);
    if (!parsed) return;
    const token = shiftedRecordToken(record.kind, parsed.suffix);
    if (!token) return;
    const key = shiftedRecordIdentity(record.scope, record.language, record.kind, token);
    const matches = shiftedRecordIndex.get(key) || [];
    matches.push(record);
    shiftedRecordIndex.set(key, matches);
  });
  window.dispatchEvent(new Event('site-content-changed'));
};
export const notifySiteContentSaved = () => {
  try {
    window.localStorage.setItem(SITE_CONTENT_SYNC_KEY, `${Date.now()}-${Math.random()}`);
  } catch {
    // Saving content still works when browser storage is unavailable.
  }
};
export const setSitePreviewDraft = (draft) => {
  previewDraft = draft?.scope && draft?.contentKey && typeof draft.value === 'string' ? draft : null;
  window.dispatchEvent(new Event('site-content-changed'));
};
export const loadSiteRecords = () => {
  if (!loadPromise) {
    loadPromise = fetch(siteContentEndpoint, { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load site content.');
        return response.json();
      })
      .then((result) => replaceSiteRecords(result.data))
      .catch((error) => { loadPromise = null; throw error; });
  }
  return loadPromise;
};
export const refreshSiteRecords = () => fetch(siteContentEndpoint, { cache: 'no-store' })
  .then((response) => {
    if (!response.ok) throw new Error('Unable to refresh site content.');
    return response.json();
  })
  .then((result) => {
    const next = Array.isArray(result.data) ? result.data : [];
    if (JSON.stringify(records) !== JSON.stringify(next)) replaceSiteRecords(next);
    loadPromise = Promise.resolve(next);
    return next;
  });

export const pageScope = () => {
  const params = new URLSearchParams(window.location.search);
  params.delete('cmsPreview');
  params.delete('cmsLanguage');
  const query = params.toString();
  return `${window.location.pathname}${query ? `?${query}` : ''}`;
};

const contentRoot = (element) => {
  const root = element?.closest?.('.navbar, .footer, .page-transition');
  if (!root) return null;
  return { element: root, scope: root.matches('.navbar') ? 'navbar' : root.matches('.footer') ? 'footer' : pageScope() };
};

export const elementPath = (element) => {
  const root = contentRoot(element);
  if (!root) return null;
  const parts = [];
  for (let item = element; item && item !== root.element; item = item.parentElement) {
    if (!item.parentElement) return null;
    parts.unshift(Array.prototype.indexOf.call(item.parentElement.children, item));
  }
  return { scope: root.scope, path: parts.join('.') || 'root' };
};

export const textDescriptor = (node) => {
  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  const parent = node.parentElement;
  if (!parent || parent.closest('script, style, textarea, input, select, [contenteditable="true"]')
    || parent.closest('svg') && parent.tagName.toLowerCase() !== 'text') return null;
  const location = elementPath(parent);
  if (!location) return null;
  const index = Array.prototype.indexOf.call(parent.childNodes, node);
  const source = textSources.get(node) ?? node.nodeValue ?? '';
  return { ...location, contentKey: `${location.path}#text${index}!${fingerprint(source)}`, kind: 'text' };
};

export const attributeDescriptor = (element, attribute) => {
  const location = elementPath(element);
  if (!location) return null;
  const current = element.getAttribute(attribute) ?? '';
  const entries = attributeSources.get(element) || {};
  const previous = entries[attribute];
  const source = previous && current === previous.applied ? previous.source : current;
  if (!previous || source !== previous.source) rememberAttributeSource(element, attribute, source);
  return { ...location, contentKey: `${location.path}@${attribute}!${fingerprint(source)}`,
    kind: attribute === 'src' && ['VIDEO', 'SOURCE'].includes(element.tagName) ? 'media'
      : attribute === 'src' || attribute === 'poster' ? 'image' : attribute === 'href' ? 'link' : 'attribute' };
};

export const imageStyleDescriptor = (element, slot, source) => {
  const location = elementPath(element);
  return location && { ...location, contentKey: `${location.path}@${slot}!${fingerprint(source)}`, kind: 'image' };
};

const stableElementIdentity = (element) => {
  const root = contentRoot(element)?.element;
  if (!root) return '';
  const parts = [];
  for (let item = element; item && item !== root; item = item.parentElement) {
    const parent = item.parentElement;
    if (!parent) return '';
    const classes = Array.from(item.classList || [])
      .filter((name) => !/^(?:is-|active$|open$|selected$|show$|hidden$|expanded$|collapsed$|loading$|disabled$|site-content-selected$)/i.test(name))
      .sort();
    const base = [item.tagName.toLowerCase(), item.id ? `#${item.id}` : '', ...classes,
      item.getAttribute('data-site-content-id') || '', item.getAttribute('data-product-id') || ''].join('.');
    const siblingIndex = Array.from(parent.children).filter((sibling) => {
      const siblingClasses = Array.from(sibling.classList || [])
        .filter((name) => !/^(?:is-|active$|open$|selected$|show$|hidden$|expanded$|collapsed$|loading$|disabled$|site-content-selected$)/i.test(name))
        .sort();
      return [sibling.tagName.toLowerCase(), sibling.id ? `#${sibling.id}` : '', ...siblingClasses,
        sibling.getAttribute('data-site-content-id') || '', sibling.getAttribute('data-product-id') || ''].join('.') === base;
    }).indexOf(item);
    parts.unshift(`${base}[${siblingIndex}]`);
  }
  return parts.join('>');
};

export const styleDescriptor = (element, property) => {
  const location = elementPath(element);
  if (!location) return null;
  const signature = stableElementIdentity(element);
  return { ...location, contentKey: `${location.path}@style:${property}!${fingerprint(signature)}`, kind: 'style' };
};

export const visibilityDescriptor = (element) => {
  const location = elementPath(element);
  if (!location) return null;
  const signature = stableElementIdentity(element);
  return { ...location, contentKey: `${location.path}@hidden!${fingerprint(signature)}`, kind: 'visibility' };
};

export const findSiteRecord = (descriptor, language) => descriptor?.scope && descriptor?.contentKey
  ? recordIndex.get(recordIdentity(descriptor.scope, descriptor.contentKey, language)) : undefined;

// Recover a saved edit when one conditional sibling changes its DOM child index.
// Source fingerprints prevent the fallback from jumping to different text or attributes.
const findShiftedSiteRecord = (descriptor, language) => {
  if (!descriptor?.scope || !descriptor?.contentKey) return undefined;
  const current = splitPathKey(descriptor.contentKey);
  if (!current) return undefined;
  const textMatch = descriptor.kind === 'text' && /^#text\d+!([0-9a-f]{8})$/i.exec(current.suffix);
  const token = shiftedRecordToken(descriptor.kind, current.suffix);
  if (!token) return undefined;
  const sourceFingerprint = textMatch ? `!${textMatch[1].toLowerCase()}` : null;
  const pathParts = current.path.split('.').map(Number);
  const candidates = shiftedRecordIndex.get(shiftedRecordIdentity(
    descriptor.scope, language, descriptor.kind, token,
  )) || [];
  const matches = candidates.filter((record) => {
    const saved = splitPathKey(record.contentKey);
    if (!saved) return false;
    const sameSource = sourceFingerprint
      ? record.contentKey.endsWith(sourceFingerprint) && /^#text\d+!/.test(saved.suffix)
      : saved.suffix === current.suffix;
    if (!sameSource) return false;
    const savedParts = saved.path.split('.').map(Number);
    if (savedParts.length !== pathParts.length) return false;
    const changes = savedParts.reduce((count, part, index) => count + (part === pathParts[index] ? 0 : 1), 0);
    return changes === 1 && savedParts.some((part, index) => Math.abs(part - pathParts[index]) === 1);
  });
  return matches.length === 1 ? matches[0] : undefined;
};

const recordFor = (descriptor, language) => {
  const current = findSiteRecord(descriptor, language) ?? findShiftedSiteRecord(descriptor, language);
  if (current || !['style', 'visibility'].includes(descriptor?.kind)) return current;
  const legacyKey = descriptor.contentKey.replace(/![0-9a-f]{8}$/i, '');
  return legacyKey === descriptor.contentKey ? undefined
    : findSiteRecord({ ...descriptor, contentKey: legacyKey }, language);
};

export const siteValue = (descriptor, language) => {
  if (previewDraft && descriptor && previewDraft.scope === descriptor.scope && previewDraft.contentKey === descriptor.contentKey
    && (previewDraft.language === language || previewDraft.language === 'all')) return previewDraft.value;
  const localizedValue = recordFor(descriptor, language)?.value;
  if (localizedValue !== undefined && localizedValue !== null) return localizedValue;
  return language === 'all' ? undefined : recordFor(descriptor, 'all')?.value;
};
