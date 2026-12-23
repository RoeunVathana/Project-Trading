import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requestApi } from '../dashboardApi';
import { SITE_API_BASE_URL, notifySiteContentSaved, replaceSiteRecords, siteRecords } from '../../frontend/siteContent';
import PageDetailsEditor from './PageDetailsEditor';
import SiteSectionsEditor from './SiteSectionsEditor';
import HeroMediaEditor from './HeroMediaEditor';
import FontLibrary from './FontLibrary';
import { PROVINCE_OPTIONS } from '../dashboardConfig';
import { HUAWEI_NAVBAR_PRODUCT_IMAGES } from '../../frontend/ProductHuawei/productAssets';
import { useLanguage } from '../../frontend/components/LanguageContext';
import { useTheme } from '../../frontend/components/ThemeContext';
import './siteContentEditor.css';

const pages = [
  ['/', 'Home'], ['/about', 'About'], ['/contact', 'Contact'],
  ['/product', 'CHINT catalog'], ['/product-huawei', 'Huawei catalog'],
  ['/distribution', 'Distribution'], ['/reference', 'References'],
  ['/reference-chint', 'CHINT references'], ['/reference-huawei', 'Huawei references'],
  ['/low-voltage', 'Low voltage'], ['/power-transmission-distribution', 'Power transmission'],
  ['/instruments-and-meters', 'Instruments and meters'],
  ['/commercial-industrial-solutions', 'Commercial and industrial'],
  ['/profile-company-trading', 'Trading profile'],
  ['/profile-company-manufacturing', 'Manufacturing profile'],
  ['/compliance', 'Compliance'], ['/get-started', 'Get started'],
  ['/capabilities/5', 'Capabilities'],
  ['/product-huawei/residential-solution', 'Huawei residential solution'],
  ['/product-huawei/success-stories', 'Huawei success stories'],
  ...Object.keys(HUAWEI_NAVBAR_PRODUCT_IMAGES).map((slug) => [`/product-huawei/${slug}`, `Huawei ${slug.replaceAll('-', ' ')}`]),
  ...PROVINCE_OPTIONS.map(({ value }) => [`/province/${value.toLowerCase().replaceAll(' ', '-')}`, `${value} province`]),
];

// Routes that share a Huawei product detail record but render different sections.
const huaweiRouteSuffixes = {
  'huawei-detail': '',
  'huawei-downloads': '/downloads',
  'huawei-smart-guard': '/learn-more-smart-guard',
  'huawei-smart-module': '/learn-more',
  'huawei-smart-energy': '/learn-more-energy',
  'huawei-string-ess': '/learn-more-string-ess',
};

const selectedRecord = (records, selected, language) => records.find((item) =>
  item.scope === selected?.scope && item.contentKey === selected?.contentKey
  && item.language === language);
const selectedStyleRecord = (records, selected, property) => {
  if (!selected) return undefined;
  const currentKey = selected.styleKeys?.[property] || `${selected.path}@style:${property}`;
  return selectedRecord(records, { ...selected, contentKey: currentKey }, 'all')
    || selectedRecord(records, { ...selected, contentKey: `${selected.path}@style:${property}` }, 'all');
};
const selectedVisibilityRecord = (records, selected) => {
  if (!selected) return undefined;
  return selectedRecord(records, { ...selected, contentKey: selected.visibilityKey || `${selected.path}@hidden` }, 'all')
    || selectedRecord(records, { ...selected, contentKey: `${selected.path}@hidden` }, 'all');
};
const fieldSummary = (item) => {
  const value = String(item.value || '').trim().replace(/\s+/g, ' ');
  if (!value) return '(Empty content)';
  if (item.kind === 'image' || item.kind === 'media') {
    try { return decodeURIComponent(new URL(value, window.location.origin).pathname.split('/').pop()) || item.label; }
    catch { return value; }
  }
  return value;
};

export default function SiteContentEditor(props) {
  const { language, setLanguage } = useLanguage();
  const { theme } = useTheme();
  const [page, setPage] = useState('/');
  return <SiteContentEditorBody key={language} {...props} language={language} setLanguage={setLanguage} theme={theme} page={page} setPage={setPage} />;
}

function SiteContentEditorBody({ token, canCreate, canUpdate, canDelete, machines = [], huaweiProducts = [], distributionPartners = [], language, setLanguage, theme, page, setPage }) {
  const { translateText } = useLanguage();
  const [routeInput, setRouteInput] = useState(page);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [records, setRecords] = useState([]);
  const [fields, setFields] = useState([]);
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const [fieldType, setFieldType] = useState('text');
  const [fieldSearch, setFieldSearch] = useState('');
  const [activeTab, setActiveTab] = useState('content');
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [value, setValue] = useState('');
  const [fontFamily, setFontFamily] = useState('system');
  const [baseSize, setBaseSize] = useState('16');
  const [elementFontSize, setElementFontSize] = useState('');
  const [elementFontWeight, setElementFontWeight] = useState('');
  const [elementColor, setElementColor] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const frameRef = useRef(null);
  const selectedPanelRef = useRef(null);
  const [autoSaveErrorKey, setAutoSaveErrorKey] = useState('');

  useEffect(() => {
    if (selected) selectedPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selected]);

  const refresh = useCallback(async () => {
    const result = await requestApi('/api/site-content', { token });
    const next = result.data || [];
    setRecords(next);
    replaceSiteRecords(next);
    return next;
  }, [token]);

  const applySavedRecord = useCallback((record) => {
    if (!record?.id) return false;
    const next = [...records];
    const index = next.findIndex((item) => item.scope === record.scope
      && item.contentKey === record.contentKey && item.language === record.language);
    if (index < 0) next.push(record);
    else next[index] = record;
    setRecords(next);
    replaceSiteRecords(next);
    return true;
  }, [records]);

  useEffect(() => {
    let active = true;
    requestApi('/api/site-content', { token }).then((result) => {
      if (!active) return;
      setRecords(result.data || []);
      replaceSiteRecords(result.data || []);
      setFontFamily(result.data?.find((item) => item.scope === 'global' && item.contentKey === 'fontFamily' && item.language === language)?.value || (language === 'km' ? 'khmer' : 'system'));
      setBaseSize(result.data?.find((item) => item.scope === 'global' && item.contentKey === 'baseSize')?.value || '16');
    }).catch((error) => { if (active) setNotice(error.message); });
    return () => { active = false; };
  }, [token, language]);

  useEffect(() => {
    const receive = (event) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === 'site-content-route') {
        setPage(event.data.path);
        setRouteInput(event.data.path);
        setFields([]);
        setInventoryLoaded(false);
        return;
      }
      if (event.data?.type === 'site-content-inventory') {
        setFields(event.data.fields || []);
        setInventoryLoaded(true);
        return;
      }
      if (event.data?.type !== 'site-content-select') return;
      const item = event.data;
      setActiveTab('content');
      setAutoSaveErrorKey('');
      setSelected(item);
      setValue(selectedRecord(siteRecords(), item, item.kind === 'text' || item.kind === 'attribute' ? language : 'all')?.value ?? item.value);
      setElementFontSize(selectedStyleRecord(siteRecords(), item, 'fontSize')?.value?.replace('px', '') || '');
      setElementFontWeight(selectedStyleRecord(siteRecords(), item, 'fontWeight')?.value || '');
      setElementColor(selectedStyleRecord(siteRecords(), item, 'color')?.value || '');
      setNotice('');
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [language, setPage]);

  const currentLanguage = selected && ['text', 'attribute'].includes(selected.kind) ? language : 'all';
  const existing = selectedRecord(records, selected, currentLanguage);
  const hasUnsavedChanges = Boolean(selected && value !== (existing?.value ?? selected.value ?? ''));
  const canPreviewDraft = selected && ['text', 'attribute'].includes(selected.kind);
  const autoSaveDraftKey = selected
    ? JSON.stringify([selected.scope, selected.contentKey, currentLanguage, value]) : '';
  const autoSaveBlocked = Boolean(autoSaveDraftKey && autoSaveErrorKey === autoSaveDraftKey);
  useEffect(() => {
    const target = frameRef.current?.contentWindow;
    if (!target) return undefined;
    const draft = hasUnsavedChanges && canPreviewDraft
      ? { scope: selected.scope, contentKey: selected.contentKey, language: currentLanguage, value }
      : null;
    target.postMessage({ type: 'site-content-draft', draft }, window.location.origin);
    return () => target.postMessage({ type: 'site-content-draft', draft: null }, window.location.origin);
  }, [selected, value, currentLanguage, hasUnsavedChanges, canPreviewDraft]);
  const existingFontSize = selectedStyleRecord(records, selected, 'fontSize');
  const existingFontWeight = selectedStyleRecord(records, selected, 'fontWeight');
  const existingColor = selectedStyleRecord(records, selected, 'color');
  const existingVisibility = selectedVisibilityRecord(records, selected);
  const existingFamily = records.find((item) => item.scope === 'global' && item.contentKey === 'fontFamily' && item.language === language);
  const existingBaseSize = records.find((item) => item.scope === 'global' && item.contentKey === 'baseSize');
  const pageEdits = records.filter((item) =>
    [page, 'navbar', 'footer'].includes(item.scope)
    && ['all', language].includes(item.language)
    && !['setting', 'style', 'section', 'visibility'].includes(item.kind));
  const hiddenEdits = records.filter((item) => [page, 'navbar', 'footer'].includes(item.scope)
    && item.kind === 'visibility' && item.value === 'true');
  const chintProductPages = useMemo(() => machines.filter((item) => item?.id != null)
    .map((item) => [`/product/${encodeURIComponent(item.id)}`, `${item.name || 'CHINT product'}${item.model ? ` · ${item.model}` : ''}`])
    .sort((left, right) => left[1].localeCompare(right[1])), [machines]);
  const huaweiProductPages = useMemo(() => huaweiProducts.filter((item) => item?.id != null)
    .map((item) => [`/product-huawei/${encodeURIComponent(item.id)}`, `${item.productName || 'Huawei product'}${item.modelCode ? ` · ${item.modelCode}` : ''}`])
    .sort((left, right) => left[1].localeCompare(right[1])), [huaweiProducts]);
  // Add every known partner detail route to the page picker.
  const provincePartnerPages = useMemo(() => distributionPartners.filter((item) => item?.id != null || item?.partnerCode != null)
    .map((item) => {
      const provinceSlug = item.provinceSlug || String(item.provinceName || item.province || '')
        .trim().toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const partnerId = item.partnerCode ?? item.id;
      return [`/province/${encodeURIComponent(provinceSlug)}/partner/${encodeURIComponent(partnerId)}`, `${item.name || item.partnerName || 'Province partner'} · ${item.provinceName || item.province || provinceSlug}`];
    })
    .filter(([route]) => !route.includes('/province//'))
    .sort((left, right) => left[1].localeCompare(right[1])), [distributionPartners]);
  const pageOptions = useMemo(() => [...pages, ...provincePartnerPages], [provincePartnerPages]);
  const pagePath = page.split('?')[0];
  const matchingHuaweiRoute = Object.entries(huaweiRouteSuffixes).find(([choice, suffix]) => {
    if (!suffix) return choice === 'huawei-detail' && /^\/product-huawei\/[^/]+$/.test(pagePath);
    return pagePath.endsWith(suffix) && /^\/product-huawei\/[^/]+\//.test(pagePath);
  })?.[0];
  const pageChoice = pageOptions.some(([path]) => path === pagePath) ? pagePath
    : /^\/product\/[^/]+$/.test(pagePath) ? 'chint-detail'
      : matchingHuaweiRoute || 'custom';
  const currentProductPages = pageChoice === 'chint-detail' ? chintProductPages : huaweiProductPages;
  const productPageFor = (path) => pageChoice === 'chint-detail'
    ? path : `${path}${huaweiRouteSuffixes[pageChoice] || ''}`;
  const fieldsByType = (kind) => fields.filter((item) => kind === 'image'
    ? item.kind === 'image' : kind === 'text'
      ? ['text', 'attribute'].includes(item.kind) : ['link', 'media'].includes(item.kind));
  const filteredFields = fieldsByType(fieldType).filter((item) =>
    `${item.label} ${item.value}`.toLowerCase().includes(fieldSearch.trim().toLowerCase()));
  // The iframe owns a separate theme provider, so pass the dashboard theme before it mounts.
  const previewUrl = useMemo(() => {
    const url = new URL(page, window.location.origin);
    url.searchParams.set('cmsPreview', '1');
    url.searchParams.set('cmsLanguage', language);
    url.searchParams.set('cmsTheme', theme);
    return url.pathname + url.search;
  }, [page, language, theme]);

  useEffect(() => {
    if (page === '/') frameRef.current?.contentWindow?.postMessage(
      { type: 'site-hero-slide', index: heroSlideIndex }, window.location.origin);
  }, [page, heroSlideIndex]);

  const run = async (work, message) => {
    setBusy(true);
    setNotice('');
    try {
      const result = await work();
      notifySiteContentSaved();
      if (!applySavedRecord(result?.data)) await refresh();
      setPreviewVersion((version) => version + 1);
      setNotice(message);
      return true;
    } catch (error) { setNotice(error.message); return false; }
    finally { setBusy(false); }
  };
  const save = (payload) => requestApi('/api/site-content', { method: 'PUT', token, body: payload });
  const deleteRecord = (id) => requestApi(`/api/site-content/${id}`, { method: 'DELETE', token });
  // Save text drafts after a short pause, then refresh the record list and preview.
  useEffect(() => {
    if (!selected || !canPreviewDraft || !hasUnsavedChanges || !canUpdate || busy) return undefined;
    if (autoSaveBlocked) return undefined;

    const payload = {
      scope: selected.scope,
      contentKey: selected.contentKey,
      language: currentLanguage,
      kind: selected.kind,
      value,
    };
    const timer = window.setTimeout(async () => {
      setBusy(true);
      setNotice('');
      try {
        const result = await requestApi('/api/site-content', { method: 'PUT', token, body: payload });
        if (!applySavedRecord(result.data)) throw new Error('The API did not return the saved database record.');
        setAutoSaveErrorKey('');
        notifySiteContentSaved();
        setPreviewVersion((version) => version + 1);
      } catch (error) {
        setAutoSaveErrorKey(autoSaveDraftKey);
        setNotice(error.message || 'Unable to save changes.');
      } finally {
        setBusy(false);
      }
    }, 700);

    return () => window.clearTimeout(timer);
  }, [selected, canPreviewDraft, hasUnsavedChanges, canUpdate, busy, autoSaveDraftKey,
    autoSaveBlocked, currentLanguage, value, token, refresh, applySavedRecord]);
  const openRoute = () => {
    try {
      const url = new URL(routeInput, window.location.origin);
      if (url.origin !== window.location.origin || url.pathname.startsWith('/dashboard')) throw new Error('Enter a public site path.');
      url.searchParams.delete('cmsPreview');
      setPage(url.pathname + url.search);
      setFields([]);
      setInventoryLoaded(false);
      setSelected(null);
      setPreviewVersion((version) => version + 1);
      setNotice('');
    } catch { setNotice('Enter a valid public site path beginning with /.'); }
  };
  const selectPage = (nextPage) => {
    if (nextPage === 'custom') return;
    const isProductPicker = nextPage === 'chint-detail' || Object.hasOwn(huaweiRouteSuffixes, nextPage);
    const productOptions = nextPage === 'chint-detail' ? chintProductPages : huaweiProductPages;
    const route = nextPage === 'chint-detail' ? productOptions[0]?.[0]
      : Object.hasOwn(huaweiRouteSuffixes, nextPage) && productOptions[0]?.[0]
        ? `${productOptions[0][0]}${huaweiRouteSuffixes[nextPage]}` : nextPage;
    if (!route || isProductPicker && !productOptions.length) {
      setNotice('No products are available in this catalog yet.');
      return;
    }
    setPage(route); setRouteInput(route); setSelected(null); setFields([]); setInventoryLoaded(false); setNotice('');
  };

  return <section className="site-editor">
    <header className="site-editor-header">
      <div><span className="site-editor-kicker">WEBSITE CONTENT</span><h1>Edit your website</h1>
        <p>Choose a page, select an item in the preview or list, and save your change.</p></div>
    </header>
    <div className="site-editor-toolbar">
      <label>Page<select value={pageChoice} onChange={(event) => selectPage(event.target.value)}>
        {pageOptions.map(([path, label]) => <option key={path} value={path}>{label}</option>)}
        <optgroup label="Product detail pages">
          <option value="chint-detail">CHINT product detail</option>
          <option value="huawei-detail">Huawei product detail</option>
          <option value="huawei-downloads">Huawei product downloads</option>
          <option value="huawei-smart-guard">Huawei SmartGuard details</option>
          <option value="huawei-smart-module">Huawei Smart module controller details</option>
          <option value="huawei-smart-energy">Huawei Smart energy controller details</option>
          <option value="huawei-string-ess">Huawei Smart String ESS details</option>
        </optgroup>
        <option value="custom">Custom route</option>
      </select></label>
      <label>Language<select value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="en">English</option><option value="km">Khmer</option>
      </select></label>
      {(pageChoice === 'chint-detail' || Object.hasOwn(huaweiRouteSuffixes, pageChoice)) && <label className="site-editor-product-picker">{pageChoice === 'chint-detail' ? 'CHINT product' : 'Huawei product'}
        <select value={pagePath} onChange={(event) => {
          const route = event.target.value;
          setPage(route); setRouteInput(route); setSelected(null); setFields([]); setInventoryLoaded(false); setNotice('');
        }}>
          {!currentProductPages.some(([path]) => productPageFor(path) === pagePath) && <option value={pagePath}>Current product</option>}
          {currentProductPages.map(([path, label]) => <option key={path} value={productPageFor(path)}>{label}</option>)}
        </select>
      </label>}
      <details className="site-editor-route-details"><summary>Open a specific page URL</summary>
        <div className="site-editor-route-input"><label>Public route<input value={routeInput} onChange={(event) => setRouteInput(event.target.value)} placeholder="/product/123" /></label>
          <button type="button" onClick={openRoute}>Open page</button></div>
      </details>
    </div>
    {notice && <p className="site-editor-notice" role="status">{notice}</p>}
    <div className="site-editor-grid">
      <div className="site-editor-preview"><div className="site-editor-preview-label"><span className="site-editor-preview-dot" />Dashboard preview · {theme === 'dark' ? 'Dark' : 'Light'} mode {hasUnsavedChanges && canPreviewDraft && <span className="site-editor-preview-badge">Unsaved preview</span>}<span>{page}</span></div><iframe key={`${previewUrl}:${previewVersion}`} ref={frameRef} src={previewUrl} title="Public page preview" data-site-content-preview="true" onLoad={() => {
        if (page === '/') frameRef.current?.contentWindow?.postMessage(
          { type: 'site-hero-slide', index: heroSlideIndex }, window.location.origin);
      }} /></div>
      <div className="site-editor-controls">
        <div className="site-editor-main-tabs" role="tablist" aria-label="Website editor tools" onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          const tabs = ['content', 'sections', 'settings'];
          const index = tabs.indexOf(activeTab);
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
            : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          event.preventDefault();
          setActiveTab(tabs[next]);
          event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
        }}>
          <button type="button" role="tab" id="site-editor-tab-content" aria-selected={activeTab === 'content'} aria-controls="site-editor-panel-content" tabIndex={activeTab === 'content' ? 0 : -1} className={activeTab === 'content' ? 'is-active' : ''} onClick={() => setActiveTab('content')}>Edit content</button>
          <button type="button" role="tab" id="site-editor-tab-sections" aria-selected={activeTab === 'sections'} aria-controls="site-editor-panel-sections" tabIndex={activeTab === 'sections' ? 0 : -1} className={activeTab === 'sections' ? 'is-active' : ''} onClick={() => setActiveTab('sections')}>Add sections</button>
          <button type="button" role="tab" id="site-editor-tab-settings" aria-selected={activeTab === 'settings'} aria-controls="site-editor-panel-settings" tabIndex={activeTab === 'settings' ? 0 : -1} className={activeTab === 'settings' ? 'is-active' : ''} onClick={() => setActiveTab('settings')}>Page settings</button>
        </div>
        <div className="site-editor-tab-panel" id="site-editor-panel-content" role="tabpanel" aria-labelledby="site-editor-tab-content" hidden={activeTab !== 'content'}>
        {page === '/' && <HeroMediaEditor slideIndex={heroSlideIndex} setSlideIndex={setHeroSlideIndex}
          records={records} token={token} run={run} save={save} deleteRecord={deleteRecord}
          canUpdate={canUpdate} canDelete={canDelete} busy={busy} />}
        <section className="site-editor-card site-editor-content-list">
          <div className="site-editor-card-heading"><div><span className="site-editor-kicker">STEP 1</span><h2>Choose content</h2></div><span className="site-editor-count">{fields.length} items</span></div>
          <p>Pick an item below or click it in the preview.</p>
          <div className="site-editor-field-tabs">
            <button type="button" className={fieldType === 'image' ? 'is-active' : ''} onClick={() => setFieldType('image')}><span>Images & covers</span> ({fieldsByType('image').length})</button>
            <button type="button" className={fieldType === 'text' ? 'is-active' : ''} onClick={() => setFieldType('text')}><span>Text</span> ({fieldsByType('text').length})</button>
            <button type="button" className={fieldType === 'other' ? 'is-active' : ''} onClick={() => setFieldType('other')}><span>Links & media</span> ({fieldsByType('other').length})</button>
          </div>
          <label>Find content<div className="site-editor-search"><input value={fieldSearch} onChange={(event) => setFieldSearch(event.target.value)} placeholder="Search this page" />{fieldSearch && <button type="button" className="site-editor-secondary" onClick={() => setFieldSearch('')} aria-label="Clear search">Clear</button>}</div></label>
          <div className="site-editor-field-list">
            {filteredFields.length ? filteredFields.map((item) => <button type="button" className={`site-editor-field-item ${selected?.scope === item.scope && selected?.contentKey === item.contentKey ? 'is-selected' : ''}`} key={`${item.scope}:${item.contentKey}`} onClick={() => {
              setAutoSaveErrorKey('');
              setSelected({ ...item, tag: item.label });
              setValue(selectedRecord(siteRecords(), item, ['text', 'attribute'].includes(item.kind) ? language : 'all')?.value ?? item.value);
              setElementFontSize(selectedStyleRecord(siteRecords(), item, 'fontSize')?.value?.replace('px', '') || '');
              setElementFontWeight(selectedStyleRecord(siteRecords(), item, 'fontWeight')?.value || '');
              setElementColor(selectedStyleRecord(siteRecords(), item, 'color')?.value || '');
            }}>
              {item.kind === 'image' && <img src={item.value?.startsWith('/image/') ? `${SITE_API_BASE_URL}${item.value}` : item.value} alt="" loading="lazy" />}
              <span><strong title={String(item.value || '')}>{fieldSummary(item)}{selectedVisibilityRecord(records, item) && <em className="site-editor-hidden-badge">Removed</em>}</strong><small>{item.kind} · {item.label}</small></span><span className="site-editor-field-chevron" aria-hidden="true">›</span>
            </button>) : <p>{!inventoryLoaded ? 'Loading page content...'
              : fieldSearch ? 'No matching items.' : 'No items in this category.'}</p>}
          </div>
        </section>
        <section className="site-editor-card site-editor-selected-content" ref={selectedPanelRef}>
          <div className="site-editor-card-heading"><div><span className="site-editor-kicker">STEP 2</span><h2>Edit selected item</h2></div>{selected && <button type="button" className="site-editor-secondary" onClick={() => setSelected(null)}>Close</button>}</div>
          {selected ? <>
            <p className="site-editor-context">{selected.scope} · {selected.tag?.toLowerCase()} · {selected.kind}</p>
            <div className="site-editor-value-editor">
              <div className="site-editor-value-heading">
                <label htmlFor="site-editor-value">Value</label>
                <button type="button" className="site-editor-save-button" disabled={!canUpdate || busy || !hasUnsavedChanges}
                  onClick={() => {
                    setAutoSaveErrorKey('');
                    run(() => save({ scope: selected.scope, contentKey: selected.contentKey, language: currentLanguage, kind: selected.kind, value }), existing ? 'Content updated and published.' : 'Content created and published.');
                  }}>
                  {busy ? 'Saving…' : 'Save & publish'}
                </button>
              </div>
              <textarea id="site-editor-value" rows={selected.kind === 'text' ? 6 : 3} value={value} onChange={(event) => {
                setAutoSaveErrorKey('');
                setValue(event.target.value);
              }} />
              {hasUnsavedChanges && canPreviewDraft && <p className="site-editor-draft-warning" role="status">
                {autoSaveBlocked ? 'Auto-save failed. Use Save & publish to retry.' : 'Changes save automatically after you pause typing.'}
              </p>}
              <span className={`site-editor-save-status${hasUnsavedChanges ? ' is-dirty' : ''}`} role="status" aria-live="polite">
                {busy ? 'Saving…' : hasUnsavedChanges ? canPreviewDraft
                  ? autoSaveBlocked ? 'Auto-save failed' : 'Saving automatically…'
                  : 'Unsaved changes · save to publish' : existing ? 'Published' : 'No changes yet'}
              </span>
            </div>
            {selected.kind === 'image' && <label>Upload replacement image<input type="file" accept="image/*" disabled={!canUpdate || busy} onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              run(async () => {
                const body = new FormData(); body.append('image', file);
                const uploaded = await requestApi('/api/site-content/image', { method: 'POST', token, body, timeoutMs: 120_000 });
                const url = uploaded.data.url;
                await save({ scope: selected.scope, contentKey: selected.contentKey, language: 'all', kind: 'image', value: url });
                setValue(url);
              }, 'Image uploaded and saved.');
            }} /></label>}
            {selected.kind === 'media' && <label>Upload replacement video<input type="file" accept="video/mp4,video/webm" disabled={!canUpdate || busy} onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              run(async () => {
                const body = new FormData(); body.append('video', file);
                const uploaded = await requestApi('/api/site-content/video', { method: 'POST', token, body, timeoutMs: 300_000 });
                const url = uploaded.data.url;
                await save({ scope: selected.scope, contentKey: selected.contentKey, language: 'all', kind: 'media', value: url });
                setValue(url);
              }, 'Video uploaded and saved.');
              event.target.value = '';
            }} /></label>}
            <div className="site-editor-actions">
              {existing && <button type="button" className="site-editor-danger" disabled={!canDelete || busy} onClick={() => run(() => deleteRecord(existing.id), 'Original content restored.')}>Remove edit</button>}
              {existingVisibility
                ? <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => run(() => deleteRecord(existingVisibility.id), 'Element restored to the page.')}>Restore to page</button>
                : <button type="button" className="site-editor-danger" disabled={!canUpdate || busy} onClick={async () => {
                  if (!window.confirm(translateText('Remove this element from the public page? You can restore it later.'))) return;
                  const success = await run(() => save({ scope: selected.scope, contentKey: selected.visibilityKey || `${selected.path}@hidden`, language: 'all', kind: 'visibility', value: 'true' }), 'Element removed from the page.');
                  if (success) setSelected(null);
                }}>Remove from page</button>}
            </div>
            {selected.kind !== 'image' && <details className="site-editor-advanced"><summary>Text appearance</summary><div className="site-editor-advanced-body">
            <div className="site-editor-inline">
              <label>Size in pixels<input type="number" min="8" max="120" value={elementFontSize} onChange={(event) => setElementFontSize(event.target.value)} placeholder="Inherited" /></label>
              <label>Weight<select value={elementFontWeight} onChange={(event) => setElementFontWeight(event.target.value)}><option value="">Inherited</option><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option><option value="800">Extra bold</option></select></label>
              <label>Text color<input type="color" value={elementColor || '#ffffff'} onChange={(event) => setElementColor(event.target.value)} aria-label="Text color" /></label>
            </div>
            <button type="button" disabled={!canUpdate || busy || !elementFontSize && !elementFontWeight && !elementColor} onClick={() => run(async () => {
              if (elementFontSize) await save({ scope: selected.scope, contentKey: selected.styleKeys?.fontSize || `${selected.path}@style:fontSize`, language: 'all', kind: 'style', value: `${elementFontSize}px` });
              if (elementFontWeight) await save({ scope: selected.scope, contentKey: selected.styleKeys?.fontWeight || `${selected.path}@style:fontWeight`, language: 'all', kind: 'style', value: elementFontWeight });
              if (elementColor) await save({ scope: selected.scope, contentKey: selected.styleKeys?.color || `${selected.path}@style:color`, language: 'all', kind: 'style', value: elementColor });
            }, 'Text appearance saved.')}>Save text appearance</button>
            {(existingFontSize || existingFontWeight || existingColor) && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => run(async () => {
              if (existingFontSize) await deleteRecord(existingFontSize.id);
              if (existingFontWeight) await deleteRecord(existingFontWeight.id);
              if (existingColor) await deleteRecord(existingColor.id);
              setElementFontSize(''); setElementFontWeight(''); setElementColor('');
            }, 'Original text appearance restored.')}>Restore text appearance</button>}
            </div></details>}
          </> : <p className="site-editor-empty">Select an item above or click one in the preview.</p>}
        </section>
        </div>
        <div className="site-editor-tab-panel" id="site-editor-panel-sections" role="tabpanel" aria-labelledby="site-editor-tab-sections" hidden={activeTab !== 'sections'}>
        <SiteSectionsEditor key={`${page}:${language}`} page={page} language={language} records={records} token={token}
          run={run} save={save} deleteRecord={deleteRecord} canCreate={canCreate} canUpdate={canUpdate}
          canDelete={canDelete} busy={busy} />
        </div>
        <div className="site-editor-tab-panel" id="site-editor-panel-settings" role="tabpanel" aria-labelledby="site-editor-tab-settings" hidden={activeTab !== 'settings'}>
        <PageDetailsEditor key={`${page}:${language}`} page={page} language={language} records={records} token={token}
          run={run} save={save} deleteRecord={deleteRecord} canUpdate={canUpdate} canDelete={canDelete} busy={busy} />
        <section className="site-editor-card site-editor-typography">
          <h2>Site typography</h2>
          <label><span>Font family for</span> {language === 'km' ? 'Khmer' : 'English'}<select value={fontFamily} onChange={(event) => setFontFamily(event.target.value)}>
            <option value="system">System sans</option><option value="inter">Inter / Noto Sans</option><option value="serif">Georgia serif</option><option value="khmer">Kantumruy Pro</option>
            {records.filter((item) => item.kind === 'font' && item.scope === 'global' && item.language === 'all').map((item) => {
              try {
                const font = JSON.parse(item.value);
                return <option key={item.id} value={`custom:${item.contentKey.slice('font:'.length)}`}>{font.name}</option>;
              } catch { return null; }
            })}
          </select></label>
          <label>Base font size<input type="number" min="12" max="24" value={baseSize} onChange={(event) => setBaseSize(event.target.value)} /></label>
          <button type="button" disabled={!canUpdate || busy} onClick={() => run(async () => {
            await save({ scope: 'global', contentKey: 'fontFamily', language, kind: 'setting', value: fontFamily });
            await save({ scope: 'global', contentKey: 'baseSize', language: 'all', kind: 'setting', value: String(baseSize) });
          }, 'Typography saved.')}>Save typography</button>
          {existingFamily && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => run(async () => {
            await deleteRecord(existingFamily.id);
            setFontFamily(language === 'km' ? 'khmer' : 'system');
          }, 'Default font family restored.')}>Restore font family</button>}
          {existingBaseSize && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => run(async () => {
            await deleteRecord(existingBaseSize.id);
            setBaseSize('16');
          }, 'Default base size restored.')}>Restore base size</button>}
        </section>
        <FontLibrary records={records} token={token} run={run} save={save} deleteRecord={deleteRecord}
          canCreate={canCreate} canUpdate={canUpdate} canDelete={canDelete} busy={busy}
          selectedFont={fontFamily} setSelectedFont={setFontFamily} language={language} />
        <section className="site-editor-card site-editor-saved">
          <h2>Saved edits on this page</h2>
          {pageEdits.length ? <div className="site-editor-saved-list">{pageEdits.map((item) => <button type="button" className="site-editor-saved-item" key={item.id} onClick={() => {
            const path = item.contentKey.split(/#text|@/)[0];
            setAutoSaveErrorKey('');
            setSelected({ ...item, path, tag: 'saved edit' });
            setValue(item.value);
          }}><strong>{item.scope} · {item.kind} · {item.language}</strong><span>{item.value || '(empty)'}</span></button>)}</div> : <p>No saved edits for this page yet.</p>}
        </section>
        {hiddenEdits.length > 0 && <section className="site-editor-card site-editor-hidden-list">
          <h2>Removed from page</h2>
          <p>These built-in elements are hidden on the public site. Restore any element here.</p>
          <div className="site-editor-section-list">{hiddenEdits.map((item) => <div className="site-editor-section-row" key={item.id}>
            <div><span>{item.scope}</span><strong>{item.contentKey.replace('@hidden', '')}</strong></div>
            <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => run(() => deleteRecord(item.id), 'Element restored to the page.')}>Restore</button>
          </div>)}</div>
        </section>}
        <p className="site-editor-hint">Product, project, partner, and support records remain editable in their dedicated dashboard sections. Open detail routes here to edit surrounding page text and styling.</p>
        </div>
      </div>
    </div>
  </section>;
}
