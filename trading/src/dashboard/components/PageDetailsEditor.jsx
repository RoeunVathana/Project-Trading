import { useState } from 'react';
import { requestApi } from '../dashboardApi';
import { SITE_API_BASE_URL } from '../../frontend/siteContent';

export default function PageDetailsEditor({ page, language, records, token, run, save, deleteRecord, canUpdate, canDelete, busy }) {
  const [draft, setDraft] = useState({});
  const recordFor = (key) => records.find((item) => item.scope === page && item.contentKey === key
    && item.language === (key === 'ogImage' ? 'all' : language));
  const valueFor = (key) => draft[key] ?? recordFor(key)?.value ?? '';
  const setValue = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const saveField = (key) => run(() => save({ scope: page, contentKey: key,
    language: key === 'ogImage' ? 'all' : language, kind: 'metadata', value: valueFor(key) }), 'Page details saved.');
  const restoreField = (key) => run(async () => {
    await deleteRecord(recordFor(key).id);
    setDraft((current) => { const next = { ...current }; delete next[key]; return next; });
  }, 'Original page details restored.');
  const socialImage = valueFor('ogImage');

  return <section className="site-editor-card site-editor-page-details">
    <h2>Page details</h2>
    <p>Set the browser title, search description, and social sharing cover for this route.</p>
    <label>Browser title<input value={valueFor('title')} onChange={(event) => setValue('title', event.target.value)} placeholder="Trading" /></label>
    <div className="site-editor-actions"><button type="button" disabled={!canUpdate || busy || !valueFor('title').trim()} onClick={() => saveField('title')}>Save title</button>
      {recordFor('title') && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => restoreField('title')}>Restore</button>}</div>
    <label>Page description<textarea rows={3} value={valueFor('description')} onChange={(event) => setValue('description', event.target.value)} placeholder="Short summary for search results" /></label>
    <div className="site-editor-actions"><button type="button" disabled={!canUpdate || busy} onClick={() => saveField('description')}>Save description</button>
      {recordFor('description') && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => restoreField('description')}>Restore</button>}</div>
    <label>Social cover image URL<input value={socialImage} onChange={(event) => setValue('ogImage', event.target.value)} placeholder="https://example.com/cover.jpg" /></label>
    {socialImage && <img className="site-editor-social-preview" src={socialImage.startsWith('/image/') ? `${SITE_API_BASE_URL}${socialImage}` : socialImage} alt="Social cover preview" />}
    <label>Upload social cover<input type="file" accept="image/*" disabled={!canUpdate || busy} onChange={(event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      run(async () => {
        const body = new FormData(); body.append('image', file);
        const uploaded = await requestApi('/api/site-content/image', { method: 'POST', token, body });
        const url = uploaded.data.url;
        await save({ scope: page, contentKey: 'ogImage', language: 'all', kind: 'metadata', value: url });
        setValue('ogImage', url);
      }, 'Social cover uploaded.');
    }} /></label>
    <div className="site-editor-actions"><button type="button" disabled={!canUpdate || busy || !socialImage.trim()} onClick={() => saveField('ogImage')}>Save social cover</button>
      {recordFor('ogImage') && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy} onClick={() => restoreField('ogImage')}>Restore</button>}</div>
  </section>;
}
