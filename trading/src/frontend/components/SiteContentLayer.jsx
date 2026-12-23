import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import { useTheme } from './ThemeContext';
import { SITE_API_BASE_URL, SITE_CONTENT_SYNC_KEY, attributeDescriptor, elementPath, imageStyleDescriptor, loadSiteRecords, pageScope, refreshSiteRecords, rememberAppliedAttribute, setSitePreviewDraft, siteRecords, siteValue, styleDescriptor, textDescriptor, visibilityDescriptor } from '../siteContent';

const fontFamilies = {
  system: 'system-ui, sans-serif',
  serif: 'Georgia, serif',
  inter: 'Inter, Noto Sans, system-ui, sans-serif',
  khmer: 'Kantumruy Pro, Noto Sans Khmer Local, sans-serif',
};
const isSitePreview = () => new URLSearchParams(window.location.search).has('cmsPreview')
  || window.frameElement?.dataset.siteContentPreview === 'true';
const cssUrlPattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/i;
const cssImageUrl = (value) => {
  const match = value?.match(cssUrlPattern);
  return match ? match[1] ?? match[2] ?? match[3]?.trim() : null;
};
const resolveImageUrl = (value) => value?.startsWith('/image/') || value?.startsWith('/site-video/')
  ? `${SITE_API_BASE_URL}${value}` : value;
const replaceCssImage = (source, url) => source.replace(cssUrlPattern, `url(${JSON.stringify(resolveImageUrl(url))})`);
const imageStyleSources = new WeakMap();
let pseudoId = 0;
const readImageStyleSource = (element, slot, current) => {
  const entries = imageStyleSources.get(element) || {};
  const previous = entries[slot];
  const source = previous && (current === previous.applied || cssImageUrl(current) === previous.overrideUrl)
    ? previous.source : current;
  entries[slot] = { source, applied: previous?.applied, overrideUrl: previous?.overrideUrl };
  imageStyleSources.set(element, entries);
  return source;
};
const markImageStyleApplied = (element, slot, applied, overrideUrl) => {
  const entries = imageStyleSources.get(element);
  entries[slot] = { ...entries[slot], applied, overrideUrl: resolveImageUrl(overrideUrl) };
};
const editableRoots = (root) => root.querySelectorAll('.navbar, .footer, .page-transition');

const applyAttributes = (root, language) => {
  root.querySelectorAll('img, video, source, a, [title], [placeholder], [alt], [aria-label]').forEach((element) => {
    const attributes = element.tagName === 'IMG' ? ['src', 'alt', 'title', 'aria-label']
      : element.tagName === 'VIDEO' ? ['src', 'poster', 'title', 'aria-label']
        : element.tagName === 'SOURCE' ? ['src']
          : element.tagName === 'A' ? ['href', 'title', 'aria-label'] : ['title', 'placeholder', 'alt', 'aria-label'];
    attributes.forEach((attribute) => {
      if (!element.hasAttribute(attribute)) return;
      const descriptor = attributeDescriptor(element, attribute);
      const override = siteValue(descriptor, ['src', 'href', 'poster'].includes(attribute) ? 'all' : language);
      if (override === undefined) return;
      const targetValue = ['src', 'poster'].includes(attribute) ? resolveImageUrl(override) : override;
      const current = element.getAttribute(attribute);
      if (current !== targetValue) {
        element.setAttribute(attribute, targetValue);
        if (attribute === 'src' && ['SOURCE', 'VIDEO'].includes(element.tagName)) {
          (element.tagName === 'SOURCE' ? element.parentElement : element)?.load?.();
        }
      }
      rememberAppliedAttribute(element, attribute, targetValue);
    });
  });
};

// Apply saved text records to public page, navigation, and footer text nodes.
const applyTextOverrides = (root, language) => {
  editableRoots(root).forEach((section) => {
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if (node.nodeValue?.trim()) {
        const override = siteValue(textDescriptor(node), language);
        if (override !== undefined && node.nodeValue !== override) node.nodeValue = override;
      }
      node = walker.nextNode();
    }
  });
};

const applyStyles = (root) => {
  const pseudoRules = [];
  root.querySelectorAll('*').forEach((element) => {
    const location = elementPath(element);
    if (!location) return;
    if (siteValue(visibilityDescriptor(element), 'all') === 'true') {
      element.style.display = 'none';
    }
    const fontSize = siteValue(styleDescriptor(element, 'fontSize'), 'all');
    const fontWeight = siteValue(styleDescriptor(element, 'fontWeight'), 'all');
    const color = siteValue(styleDescriptor(element, 'color'), 'all');
    if (fontSize) element.style.fontSize = fontSize;
    if (fontWeight) element.style.fontWeight = fontWeight;
    if (color) element.style.color = color;
    for (let index = 0; index < element.style.length; index += 1) {
      const property = element.style.item(index);
      if (!property.startsWith('--')) continue;
      const current = element.style.getPropertyValue(property);
      if (!cssImageUrl(current)) continue;
      const slot = `var:${property}`;
      const source = readImageStyleSource(element, slot, current);
      const override = siteValue(imageStyleDescriptor(element, slot, source), 'all');
      if (override === undefined) continue;
      const next = replaceCssImage(source, override);
      if (current !== next) element.style.setProperty(property, next);
      markImageStyleApplied(element, slot, next, override);
    }
    for (const pseudo of ['', 'before', 'after']) {
      const current = getComputedStyle(element, pseudo ? `::${pseudo}` : undefined).backgroundImage;
      if (!cssImageUrl(current)) continue;
      const slot = pseudo ? `pseudo:${pseudo}:backgroundImage` : 'style:backgroundImage';
      const source = readImageStyleSource(element, slot, current);
      const override = siteValue(imageStyleDescriptor(element, slot, source), 'all');
      if (override === undefined) continue;
      const next = replaceCssImage(source, override);
      if (pseudo) {
        if (!element.dataset.siteContentNode) element.dataset.siteContentNode = String(++pseudoId);
        pseudoRules.push(`[data-site-content-node="${element.dataset.siteContentNode}"]::${pseudo} { background-image: ${next} !important; }`);
        markImageStyleApplied(element, slot, next, override);
      } else {
        if (current !== next) element.style.backgroundImage = next;
        markImageStyleApplied(element, slot, getComputedStyle(element).backgroundImage, override);
        if (element.classList.contains('new-home-hero__background')) {
          const poster = element.parentElement?.querySelector('video.new-home-hero__video[poster]');
          if (poster && siteValue(attributeDescriptor(poster, 'poster'), 'all') === undefined) {
            const posterUrl = resolveImageUrl(override);
            if (poster.getAttribute('poster') !== posterUrl) poster.setAttribute('poster', posterUrl);
            rememberAppliedAttribute(poster, 'poster', posterUrl);
          }
        }
      }
    }
  });
  let sheet = document.getElementById('site-content-pseudo-styles');
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = 'site-content-pseudo-styles';
    document.head.appendChild(sheet);
  }
  const rules = pseudoRules.join('\n');
  if (sheet.textContent !== rules) sheet.textContent = rules;
};

const applyTypography = (language) => {
  const root = document.documentElement;
  const family = siteValue({ scope: 'global', contentKey: 'fontFamily' }, language);
  const size = siteValue({ scope: 'global', contentKey: 'baseSize' }, 'all');
  const managedFonts = siteRecords().filter((record) => record.kind === 'font' && record.scope === 'global');
  const faces = managedFonts.flatMap((record) => {
    try {
      const metadata = JSON.parse(record.value);
      const id = record.contentKey.slice('font:'.length);
      const format = metadata.url.match(/\.(woff2?|ttf|otf)$/i)?.[1]?.toLowerCase();
      const formatName = format === 'woff2' ? 'woff2' : format === 'woff' ? 'woff' : format === 'otf' ? 'opentype' : 'truetype';
      if (!/^font:[0-9a-f-]{36}$/i.test(record.contentKey) || !metadata.name || !/^\/site-font\/[a-f0-9-]+\.(woff2?|ttf|otf)$/i.test(metadata.url)) return [];
      return [`@font-face{font-family:${JSON.stringify(`SiteFont-${id}`)};src:url(${JSON.stringify(`${SITE_API_BASE_URL}${metadata.url}`)}) format(${JSON.stringify(formatName)});font-style:normal;font-weight:400;font-display:swap}`];
    } catch { return []; }
  });
  let fontFaceStyle = document.getElementById('site-managed-font-faces');
  if (faces.length) {
    if (!fontFaceStyle) {
      fontFaceStyle = document.createElement('style');
      fontFaceStyle.id = 'site-managed-font-faces';
      document.head.appendChild(fontFaceStyle);
    }
    const rules = faces.join('\n');
    if (fontFaceStyle.textContent !== rules) fontFaceStyle.textContent = rules;
  } else fontFaceStyle?.remove();

  let selectedFamily = fontFamilies[family];
  if (typeof family === 'string' && family.startsWith('custom:')) {
    const customId = family.slice('custom:'.length);
    const registered = managedFonts.some((record) => record.contentKey === `font:${customId}`);
    if (registered) selectedFamily = `${JSON.stringify(`SiteFont-${customId}`)}, sans-serif`;
  }
  if (selectedFamily) {
    root.style.setProperty('--font-family', selectedFamily);
    root.style.setProperty('--font-display', selectedFamily);
    if (language === 'km') root.style.setProperty('--font-family-khmer', selectedFamily);
    else root.style.removeProperty('--font-family-khmer');
  } else {
    root.style.removeProperty('--font-family');
    root.style.removeProperty('--font-display');
    root.style.removeProperty('--font-family-khmer');
  }
  if (size) root.style.setProperty('--site-font-base-size', `${size}px`);
  else root.style.removeProperty('--site-font-base-size');
};
const applyPageDetails = (language) => {
  const scope = pageScope();
  const title = siteValue({ scope, contentKey: 'title' }, language)
    ?? siteValue({ scope, contentKey: 'title' }, 'en');
  const description = siteValue({ scope, contentKey: 'description' }, language)
    ?? siteValue({ scope, contentKey: 'description' }, 'en');
  document.title = title || 'Trading';
  const updateMeta = (selector, attribute, name, value) => {
    let element = document.head.querySelector(selector);
    if (!value) {
      if (element?.dataset.siteContentMeta === 'true') element.remove();
      return;
    }
    if (!element) {
      element = document.createElement('meta');
      element.setAttribute(attribute, name);
      element.dataset.siteContentMeta = 'true';
      document.head.appendChild(element);
    }
    element.content = value;
  };
  updateMeta('meta[name="description"]', 'name', 'description', description);
  updateMeta('meta[property="og:title"]', 'property', 'og:title', title);
  updateMeta('meta[property="og:description"]', 'property', 'og:description', description);
  const socialImage = siteValue({ scope, contentKey: 'ogImage' }, 'all');
  updateMeta('meta[property="og:image"]', 'property', 'og:image',
    socialImage ? new URL(resolveImageUrl(socialImage), window.location.origin).href : '');
};

const listContentFields = (root, language) => {
  const fields = [];
  const add = (descriptor, value, label, element) => {
    if (!descriptor) return;
    const styleKeys = element ? Object.fromEntries(['fontSize', 'fontWeight', 'color']
      .map((property) => [property, styleDescriptor(element, property).contentKey])) : undefined;
    const visibilityKey = element ? visibilityDescriptor(element).contentKey : undefined;
    fields.push({ ...descriptor, value, label, styleKeys, visibilityKey });
  };
  for (const section of editableRoots(root)) {
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if (node.nodeValue?.trim()) {
        const descriptor = textDescriptor(node);
        add(descriptor, siteValue(descriptor, language) ?? node.nodeValue,
          node.parentElement?.tagName.toLowerCase() || 'text', node.parentElement);
      }
      node = walker.nextNode();
    }
    for (const element of [section, ...section.querySelectorAll('*')]) {
      const label = `${element.tagName.toLowerCase()}${element.classList?.length ? `.${element.classList[0]}` : ''}`;
      const attributes = element.tagName === 'IMG' ? ['src', 'alt']
        : element.tagName === 'VIDEO' ? ['poster', 'src']
          : element.tagName === 'SOURCE' ? ['src']
            : element.tagName === 'A' ? ['href'] : [];
      if (element.hasAttribute('placeholder')) attributes.push('placeholder');
      if (element.hasAttribute('title')) attributes.push('title');
      if (element.hasAttribute('aria-label')) attributes.push('aria-label');
      attributes.forEach((attribute) => {
        if (!element.hasAttribute(attribute)) return;
        const descriptor = attributeDescriptor(element, attribute);
        add(descriptor, siteValue(descriptor, ['src', 'href', 'poster'].includes(attribute) ? 'all' : language)
          ?? element.getAttribute(attribute), `${label} ${attribute}`, element);
      });
      for (let index = 0; index < element.style.length; index += 1) {
        const property = element.style.item(index);
        const current = element.style.getPropertyValue(property);
        if (!property.startsWith('--') || !cssImageUrl(current)) continue;
        const slot = `var:${property}`;
        const source = readImageStyleSource(element, slot, current);
        const descriptor = imageStyleDescriptor(element, slot, source);
        add(descriptor, siteValue(descriptor, 'all') ?? cssImageUrl(source), `${label} ${property}`, element);
      }
      for (const pseudo of ['', 'before', 'after']) {
        const current = getComputedStyle(element, pseudo ? `::${pseudo}` : undefined).backgroundImage;
        if (!cssImageUrl(current)) continue;
        const slot = pseudo ? `pseudo:${pseudo}:backgroundImage` : 'style:backgroundImage';
        const source = readImageStyleSource(element, slot, current);
        const descriptor = imageStyleDescriptor(element, slot, source);
        add(descriptor, siteValue(descriptor, 'all') ?? cssImageUrl(source),
          `${label} ${pseudo ? `::${pseudo} ` : ''}cover`, element);
      }
    }
  }
  return fields;
};

const previewTarget = (element, event) => {
  if (event.ctrlKey) {
    for (let item = element; item && elementPath(item); item = item.parentElement) {
      const current = getComputedStyle(item).backgroundImage;
      if (cssImageUrl(current)) {
        const source = readImageStyleSource(item, 'style:backgroundImage', current);
        return { descriptor: imageStyleDescriptor(item, 'style:backgroundImage', source), element: item, value: cssImageUrl(current) };
      }
    }
  }
  if (event.altKey) {
    const target = element.closest('a, img, [placeholder], [title], [aria-label]');
    const attribute = target?.tagName === 'A' ? 'href' : target?.tagName === 'IMG' ? 'alt'
      : target?.hasAttribute('placeholder') ? 'placeholder' : target?.hasAttribute('title') ? 'title' : 'aria-label';
    if (target) return { descriptor: attributeDescriptor(target, attribute), element: target, value: target.getAttribute(attribute) || '' };
  }
  if (element.tagName === 'IMG') return { descriptor: attributeDescriptor(element, 'src'), element, value: element.getAttribute('src') || '' };
  if (element.tagName === 'VIDEO' && element.hasAttribute('poster')) {
    return { descriptor: attributeDescriptor(element, 'poster'), element, value: element.getAttribute('poster') || '' };
  }
  const caretNode = document.caretPositionFromPoint?.(event.clientX, event.clientY)?.offsetNode
    || document.caretRangeFromPoint?.(event.clientX, event.clientY)?.startContainer;
  const caretDescriptor = caretNode?.nodeType === Node.TEXT_NODE && textDescriptor(caretNode);
  if (caretDescriptor && element.contains(caretNode)) {
    return { descriptor: caretDescriptor, element: caretNode.parentElement, value: caretNode.nodeValue };
  }
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const descriptor = node.nodeValue?.trim() && textDescriptor(node);
    if (descriptor) return { descriptor, element: node.parentElement, value: node.nodeValue };
    node = walker.nextNode();
  }
  if (element.closest('a')) {
    const link = element.closest('a');
    return { descriptor: attributeDescriptor(link, 'href'), element: link, value: link.getAttribute('href') || '' };
  }
  return null;
};

export default function SiteContentLayer() {
  const location = useLocation();
  const { language } = useLanguage();
  const { theme } = useTheme();
  useEffect(() => {
    let scheduleTimer = 0;
    let inventoryTimer = 0;
    let refreshTimer = 0;
    let refreshInFlight = false;
    let pendingTextRefresh = false;
    const refreshPublishedContent = () => {
      if (document.visibilityState === 'hidden' || refreshInFlight) return;
      refreshInFlight = true;
      refreshSiteRecords()
        .catch(() => {})
        .finally(() => { refreshInFlight = false; });
    };
    const apply = () => {
      const root = document.getElementById('root');
      if (!root) return;
      if (siteRecords().length || isSitePreview()) applyAttributes(root, language);
      applyTextOverrides(root, language);
      if (isSitePreview() || siteRecords().some((record) => ['image', 'style'].includes(record.kind))) applyStyles(root);
      applyTypography(language);
      applyPageDetails(language);
      if (isSitePreview() && window.parent !== window) {
        if (!inventoryTimer) inventoryTimer = window.setTimeout(() => {
          inventoryTimer = 0;
          window.parent.postMessage({ type: 'site-content-inventory', fields: listContentFields(root, language) }, window.location.origin);
        }, 160);
      }
      if (pendingTextRefresh) {
        pendingTextRefresh = false;
        window.dispatchEvent(new Event('site-content-changed'));
      }
    };
    const schedule = () => {
      if (!scheduleTimer) scheduleTimer = window.setTimeout(() => { scheduleTimer = 0; apply(); }, 80);
    };
    loadSiteRecords().then(() => {
      pendingTextRefresh = true;
      schedule();
    }).catch(() => {});
    schedule();
    const refreshAfterSave = (event) => {
      if (event.key !== SITE_CONTENT_SYNC_KEY || !event.newValue) return;
      refreshPublishedContent();
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'hidden' || refreshTimer) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = 0;
        refreshPublishedContent();
      }, 0);
    };
    const refreshInterval = window.setInterval(refreshPublishedContent, 15_000);
    window.addEventListener('site-content-changed', schedule);
    window.addEventListener('storage', refreshAfterSave);
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    const observer = new MutationObserver((changes) => {
      if (changes.some((change) => change.type === 'childList' && change.addedNodes.length
        || change.type === 'characterData'
        || change.type === 'attributes' && ['src', 'href', 'poster', 'style'].includes(change.attributeName))) schedule();
    });
    const root = document.getElementById('root');
    if (root) observer.observe(root, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['src', 'href', 'poster', 'style'] });
    return () => {
      observer.disconnect();
      window.removeEventListener('site-content-changed', schedule);
      window.removeEventListener('storage', refreshAfterSave);
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.clearInterval(refreshInterval);
      window.clearTimeout(scheduleTimer);
      window.clearTimeout(inventoryTimer);
      window.clearTimeout(refreshTimer);
      document.title = 'Trading';
    };
  }, [location.pathname, location.search, language, theme]);

  useEffect(() => {
    if (isSitePreview()) return undefined;
    const openEditedLink = (event) => {
      const link = event.target?.closest?.('a');
      if (!link) return;
      const destination = siteValue(attributeDescriptor(link, 'href'), 'all');
      if (!destination) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.metaKey || event.ctrlKey || link.target === '_blank') {
        window.open(destination, '_blank', 'noopener,noreferrer');
      } else {
        window.location.assign(destination);
      }
    };
    document.addEventListener('click', openEditedLink, true);
    return () => document.removeEventListener('click', openEditedLink, true);
  }, [location.search]);

  useEffect(() => {
    if (!isSitePreview() || window.parent === window) return undefined;
    window.parent.postMessage({ type: 'site-content-route', path: pageScope() }, window.location.origin);
    const onDraft = (event) => {
      if (event.origin !== window.location.origin || event.source !== window.parent
        || event.data?.type !== 'site-content-draft') return;
      setSitePreviewDraft(event.data.draft);
    };
    window.addEventListener('message', onDraft);
    const onClick = (event) => {
      if (event.shiftKey) {
        const link = event.target?.closest?.('a');
        if (!link) return;
        event.preventDefault();
        event.stopPropagation();
        const destination = new URL(link.getAttribute('href') || '', window.location.href);
        if (destination.origin !== window.location.origin) return;
        destination.searchParams.set('cmsPreview', '1');
        destination.searchParams.set('cmsLanguage', language);
        destination.searchParams.set('cmsTheme', theme);
        window.location.assign(destination.href);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const target = previewTarget(event.target, event);
      if (!target) return;
      document.querySelector('.site-content-selected')?.classList.remove('site-content-selected');
      target.element.classList.add('site-content-selected');
      const styleKeys = Object.fromEntries(['fontSize', 'fontWeight', 'color']
        .map((property) => [property, styleDescriptor(target.element, property).contentKey]));
      window.parent.postMessage({ type: 'site-content-select', ...target.descriptor, value: target.value,
        tag: target.element.tagName, styleKeys, visibilityKey: visibilityDescriptor(target.element).contentKey }, window.location.origin);
    };
    document.addEventListener('click', onClick, true);
    document.documentElement.dataset.sitePreview = 'true';
    return () => {
      window.removeEventListener('message', onDraft);
      document.removeEventListener('click', onClick, true);
      setSitePreviewDraft(null);
      delete document.documentElement.dataset.sitePreview;
    };
  }, [location.search, language, theme]);

  return null;
}
