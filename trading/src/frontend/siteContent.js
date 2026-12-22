export const SITE_API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
export const SITE_CONTENT_SYNC_KEY = 'efs-site-content-updated';
let records = [];
let recordIndex = new Map();
let loadPromise;
let previewDraft = null;
const recordIdentity = (scope, contentKey, language) => `${scope}\u0000${contentKey}\u0000${language}`;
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
    loadPromise = fetch(siteContentEndpoint)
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
    replaceSiteRecords(next);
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

export const styleDescriptor = (element, property) => {
  const location = elementPath(element);
  return location && { ...location, contentKey: `${location.path}@style:${property}`, kind: 'style' };
};

export const findSiteRecord = (descriptor, language) => descriptor?.scope && descriptor?.contentKey
  ? recordIndex.get(recordIdentity(descriptor.scope, descriptor.contentKey, language)) : undefined;

export const siteValue = (descriptor, language) => {
  if (previewDraft && descriptor && previewDraft.scope === descriptor.scope && previewDraft.contentKey === descriptor.contentKey
    && (previewDraft.language === language || previewDraft.language === 'all')) return previewDraft.value;
  return findSiteRecord(descriptor, language)?.value ?? findSiteRecord(descriptor, 'all')?.value;
};
