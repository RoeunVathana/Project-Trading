import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requestApi } from '../dashboardApi';
import { SITE_API_BASE_URL, replaceSiteRecords, siteRecords } from '../../frontend/siteContent';
import PageDetailsEditor from './PageDetailsEditor';
import { PROVINCE_OPTIONS } from '../dashboardConfig';
import { HUAWEI_NAVBAR_PRODUCT_IMAGES } from '../../frontend/ProductHuawei/productAssets';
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

const selectedRecord = (records, selected, language) => records.find((item) =>
  item.scope === selected?.scope && item.contentKey === selected?.contentKey
  && item.language === language);

export default function SiteContentEditor({ token, canUpdate, canDelete }) {
  const [page, setPage] = useState('/');
  const [routeInput, setRouteInput] = useState('/');
  const [previewVersion, setPreviewVersion] = useState(0);
  const [language, setLanguage] = useState('en');
  const [records, setRecords] = useState([]);
  const [fields, setFields] = useState([]);
  const [fieldType, setFieldType] = useState('image');
  const [fieldSearch, setFieldSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [value, setValue] = useState('');
  const [fontFamily, setFontFamily] = useState('system');
  const [baseSize, setBaseSize] = useState('16');
  const [elementFontSize, setElementFontSize] = useState('');
  const [elementFontWeight, setElementFontWeight] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const frameRef = useRef(null);

  const refresh = useCallback(async () => {
    const result = await requestApi('/api/site-content', { token });
    const next = result.data || [];
    setRecords(next);
    replaceSiteRecords(next);
    return next;
  }, [token]);

  useEffect(() => {
    let active = true;
    requestApi('/api/site-content', { token }).then((result) => {
      if (!active) return;
      setRecords(result.data || []);
      replaceSiteRecords(result.data || []);
      setFontFamily(result.data?.find((item) => item.scope === 'global' && item.contentKey === 'fontFamily' && item.language === 'en')?.value || 'system');
      setBaseSize(result.data?.find((item) => item.scope === 'global' && item.contentKey === 'baseSize')?.value || '16');
    }).catch((error) => { if (active) setNotice(error.message); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    const receive = (event) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === 'site-content-route') {
        setPage(event.data.path);
        setRouteInput(event.data.path);
        return;
      }
      if (event.data?.type === 'site-content-inventory') {
        setFields(event.data.fields || []);
        return;
      }
      if (event.data?.type !== 'site-content-select') return;
      const item = event.data;
      setSelected(item);
      setValue(selectedRecord(siteRecords(), item, item.kind === 'text' || item.kind === 'attribute' ? language : 'all')?.value ?? item.value);
      setElementFontSize(selectedRecord(siteRecords(), { ...item, contentKey: `${item.path}@style:fontSize` }, 'all')?.value?.replace('px', '') || '');
      setElementFontWeight(selectedRecord(siteRecords(), { ...item, contentKey: `${item.path}@style:fontWeight` }, 'all')?.value || '');
      setNotice('');
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [language]);

  const currentLanguage = selected && ['text', 'attribute'].includes(selected.kind) ? language : 'all';
  const existing = selectedRecord(records, selected, currentLanguage);
  const existingFontSize = selected && selectedRecord(records, { ...selected, contentKey: `${selected.path}@style:fontSize` }, 'all');
  const existingFontWeight = selected && selectedRecord(records, { ...selected, contentKey: `${selected.path}@style:fontWeight` }, 'all');
  const existingFamily = records.find((item) => item.scope === 'global' && item.contentKey === 'fontFamily' && item.language === language);
  const existingBaseSize = records.find((item) => item.scope === 'global' && item.contentKey === 'baseSize');
  const pageEdits = records.filter((item) =>
    [page, 'navbar', 'footer'].includes(item.scope)
    && ['all', language].includes(item.language)
    && !['setting', 'style'].includes(item.kind));
  const fieldsByType = (kind) => fields.filter((item) => kind === 'image'
    ? item.kind === 'image' : kind === 'text'
      ? ['text', 'attribute'].includes(item.kind) : ['link', 'media'].includes(item.kind));
  const filteredFields = fieldsByType(fieldType).filter((item) =>
    `${item.label} ${item.value}`.toLowerCase().includes(fieldSearch.trim().toLowerCase()));
  const previewUrl = useMemo(() => {
    const url = new URL(page, window.location.origin);
    url.searchParams.set('cmsPreview', '1');
    url.searchParams.set('cmsLanguage', language);
    return url.pathname + url.search;
  }, [page, language]);

  const run = async (work, message) => {
    setBusy(true);
    setNotice('');
    try {
      await work();
      await refresh();
      setPreviewVersion((version) => version + 1);
      setNotice(message);
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };
  const save = (payload) => requestApi('/api/site-content', { method: 'PUT', token, body: payload });
  const deleteRecord = (id) => requestApi(`/api/site-content/${id}`, { method: 'DELETE', token });
  const openRoute = () => {
    try {
      const url = new URL(routeInput, window.location.origin);
      if (url.origin !== window.location.origin || url.pathname.startsWith('/dashboard')) throw new Error('Enter a public site path.');
      url.searchParams.delete('cmsPreview');
      setPage(url.pathname + url.search);
      setFields([]);
      setSelected(null);
      setPreviewVersion((version) => version + 1);
      setNotice('');
    } catch { setNotice('Enter a valid public site path beginning with /.'); }
  };

  return <section className="site-editor">
    <header className="site-editor-header">
      <div><span className="site-editor-kicker">WEBSITE CONTENT</span><h1>Page editor</h1>
        <p>Choose any text, image, or cover from the page content list, or click it in the preview. Shift-click to use menus and reveal carousel slides.</p></div>
    </header>
    <div className="site-editor-toolbar">
      <label>Page<select value={pages.some(([path]) => path === page) ? page : 'custom'} onChange={(event) => {
        if (event.target.value === 'custom') return;
        setPage(event.target.value); setRouteInput(event.target.value); setSelected(null); setFields([]);
      }}>
        {pages.map(([path, label]) => <option key={path} value={path}>{label}</option>)}
        <option value="custom">Custom route</option>
      </select></label>
      <label>Public route<input value={routeInput} onChange={(event) => setRouteInput(event.target.value)} placeholder="/product/123" /></label>
      <button type="button" onClick={openRoute}>Open route</button>
      <label>Text language<select value={language} onChange={(event) => {
        const next = event.target.value;
        setLanguage(next);
        setFields([]);
        setFontFamily(records.find((item) => item.scope === 'global' && item.contentKey === 'fontFamily' && item.language === next)?.value || (next === 'km' ? 'khmer' : 'system'));
        if (selected) setValue(selectedRecord(records, selected, ['text', 'attribute'].includes(selected.kind) ? next : 'all')?.value ?? selected.value);
      }}>
        <option value="en">English</option><option value="km">Khmer</option>
      </select></label>
    </div>
    {notice && <p className="site-editor-notice" role="status">{notice}</p>}
    <div className="site-editor-grid">
      <div className="site-editor-preview"><iframe key={`${previewUrl}:${previewVersion}`} ref={frameRef} src={previewUrl} title="Public page preview" data-site-content-preview="true" /></div>
      <div className="site-editor-controls">
        <PageDetailsEditor key={`${page}:${language}`} page={page} language={language} records={records} token={token}
          run={run} save={save} deleteRecord={deleteRecord} canUpdate={canUpdate} canDelete={canDelete} busy={busy} />
        <section className="site-editor-card">
          <h2>Page content</h2>
          <p>Every rendered text item, image, cover, and link on the selected page appears here. Use the preview controls to show other carousel slides and hidden menus.</p>
          <div className="site-editor-field-tabs">
            <button type="button" className={fieldType === 'image' ? 'is-active' : ''} onClick={() => setFieldType('image')}>Images & covers ({fieldsByType('image').length})</button>
            <button type="button" className={fieldType === 'text' ? 'is-active' : ''} onClick={() => setFieldType('text')}>Text ({fieldsByType('text').length})</button>
            <button type="button" className={fieldType === 'other' ? 'is-active' : ''} onClick={() => setFieldType('other')}>Links & media ({fieldsByType('other').length})</button>
          </div>
          <label>Find content<input value={fieldSearch} onChange={(event) => setFieldSearch(event.target.value)} placeholder="Search this page" /></label>
          <div className="site-editor-field-list">
            {filteredFields.length ? filteredFields.map((item) => <button type="button" className="site-editor-field-item" key={`${item.scope}:${item.contentKey}`} onClick={() => {
              setSelected({ ...item, tag: item.label });
              setValue(selectedRecord(siteRecords(), item, ['text', 'attribute'].includes(item.kind) ? language : 'all')?.value ?? item.value);
              setElementFontSize(selectedRecord(siteRecords(), { ...item, contentKey: `${item.path}@style:fontSize` }, 'all')?.value?.replace('px', '') || '');
              setElementFontWeight(selectedRecord(siteRecords(), { ...item, contentKey: `${item.path}@style:fontWeight` }, 'all')?.value || '');
            }}>
              {item.kind === 'image' && <img src={item.value?.startsWith('/image/') ? `${SITE_API_BASE_URL}${item.value}` : item.value} alt="" loading="lazy" />}
              <span><strong>{item.label}</strong><small>{item.value || '(empty)'}</small></span>
            </button>) : <p>{fields.length ? 'No matching items.' : 'Loading page content...'}</p>}
          </div>
        </section>
        <section className="site-editor-card">
          <h2>Selected content</h2>
          {selected ? <>
            <p className="site-editor-context">{selected.scope} · {selected.tag?.toLowerCase()} · {selected.kind}</p>
            <label>Value<textarea rows={selected.kind === 'text' ? 6 : 3} value={value} onChange={(event) => setValue(event.target.value)} /></label>
            {selected.kind === 'image' && <label>Upload replacement image<input type="file" accept="image/*" disabled={!canUpdate || busy} onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              run(async () => {
                const body = new FormData(); body.append('image', file);
                const uploaded = await requestApi('/api/site-content/image', { method: 'POST', token, body });
                const url = uploaded.data.url;
                await save({ scope: selected.scope, contentKey: selected.contentKey, language: 'all', kind: 'image', value: url });
                setValue(url);
              }, 'Image uploaded and saved.');
            }} /></label>}
            <div className="site-editor-actions">
              <button type="button" disabled={!canUpdate || busy} onClick={() => run(() => save({ scope: selected.scope, contentKey: selected.contentKey, language: currentLanguage, kind: selected.kind, value }), 'Content saved.')}>Save content</button>
              {existing && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => run(() => deleteRecord(existing.id), 'Original content restored.')}>Restore original</button>}
            </div>
            {selected.kind !== 'image' && <><hr />
            <h3>Font style for this element</h3>
            <div className="site-editor-inline">
              <label>Size in pixels<input type="number" min="8" max="120" value={elementFontSize} onChange={(event) => setElementFontSize(event.target.value)} placeholder="Inherited" /></label>
              <label>Weight<select value={elementFontWeight} onChange={(event) => setElementFontWeight(event.target.value)}><option value="">Inherited</option><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option><option value="800">Extra bold</option></select></label>
            </div>
            <button type="button" disabled={!canUpdate || busy || !elementFontSize && !elementFontWeight} onClick={() => run(async () => {
              if (elementFontSize) await save({ scope: selected.scope, contentKey: `${selected.path}@style:fontSize`, language: 'all', kind: 'style', value: `${elementFontSize}px` });
              if (elementFontWeight) await save({ scope: selected.scope, contentKey: `${selected.path}@style:fontWeight`, language: 'all', kind: 'style', value: elementFontWeight });
            }, 'Font style saved.')}>Save font style</button></>}
            {(existingFontSize || existingFontWeight) && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => run(async () => {
              if (existingFontSize) await deleteRecord(existingFontSize.id);
              if (existingFontWeight) await deleteRecord(existingFontWeight.id);
              setElementFontSize(''); setElementFontWeight('');
            }, 'Original font style restored.')}>Restore font style</button>}
          </> : <p>Click a text item or image in the preview to select it.</p>}
        </section>
        <section className="site-editor-card">
          <h2>Site typography</h2>
          <label>Font family for {language === 'km' ? 'Khmer' : 'English'}<select value={fontFamily} onChange={(event) => setFontFamily(event.target.value)}>
            <option value="system">System sans</option><option value="inter">Inter / Noto Sans</option><option value="serif">Georgia serif</option><option value="khmer">Kantumruy Pro</option>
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
        <section className="site-editor-card">
          <h2>Saved edits on this page</h2>
          {pageEdits.length ? <div className="site-editor-saved-list">{pageEdits.map((item) => <button type="button" className="site-editor-saved-item" key={item.id} onClick={() => {
            const path = item.contentKey.split(/#text|@/)[0];
            setSelected({ ...item, path, tag: 'saved edit' });
            setValue(item.value);
          }}><strong>{item.scope} · {item.kind} · {item.language}</strong><span>{item.value || '(empty)'}</span></button>)}</div> : <p>No saved edits for this page yet.</p>}
        </section>
        <p className="site-editor-hint">Product, project, partner, and support records remain editable in their dedicated dashboard sections. Open detail routes here to edit surrounding page text and styling.</p>
      </div>
    </div>
  </section>;
}
