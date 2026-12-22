import { useState } from 'react';
import { requestApi } from '../dashboardApi';
import { SITE_API_BASE_URL } from '../../frontend/siteContent';
import { useLanguage } from '../../frontend/components/LanguageContext';

const blank = { type: 'text', title: '', body: '', imageUrl: '', linkUrl: '', linkLabel: '' };
const parseSection = (record) => {
  try { return JSON.parse(record.value); }
  catch { return null; }
};

export default function SiteSectionsEditor({ page, language, records, token, run, save, deleteRecord,
  canCreate, canUpdate, canDelete, busy }) {
  const [draft, setDraft] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const { translateText } = useLanguage();
  const sections = records.filter((item) => item.scope === page && item.kind === 'section'
    && item.language === language).map((record) => ({ record, data: parseSection(record) }))
    .filter((item) => item.data);
  const editing = sections.find((item) => item.record.id === editingId)?.record;
  const updateDraft = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const reset = () => { setDraft(blank); setEditingId(null); setShowForm(false); setUploadError(''); };
  const submit = async (event) => {
    event.preventDefault();
    const success = await run(() => editing
      ? save({ scope: editing.scope, contentKey: editing.contentKey, language, kind: 'section', value: JSON.stringify(draft) })
      : requestApi('/api/site-content/section', { method: 'POST', token,
        body: { scope: page, language, value: draft } }), editing ? 'Section updated.' : 'Section created.');
    if (success) reset();
  };

  return <section className="site-editor-card site-editor-sections">
    <div className="site-editor-card-heading">
      <div><span className="site-editor-kicker">CREATE · EDIT · DELETE</span><h2>Custom sections</h2></div>
      {!showForm && canCreate && <button type="button" onClick={() => { setDraft(blank); setEditingId(null); setShowForm(true); }}>+ Add section</button>}
    </div>
    <p>Add a text, image, or link section below the selected page. Sections are saved separately for English and Khmer.</p>
    {sections.length ? <div className="site-editor-section-list">{sections.map(({ record, data }) =>
      <div className="site-editor-section-row" key={record.id}>
        <div><span>{data.type}</span><strong>{data.title || data.body.slice(0, 70)}</strong></div>
        <div className="site-editor-section-row-actions">
          {canUpdate && <button type="button" className="site-editor-secondary" disabled={busy} onClick={() => {
            setDraft({ ...blank, ...data }); setEditingId(record.id); setShowForm(true);
          }}>Edit</button>}
          {canDelete && <button type="button" className="site-editor-danger" disabled={busy} onClick={() => {
            if (!window.confirm(translateText('Delete this section from the public page?'))) return;
            run(() => deleteRecord(record.id), 'Section deleted.');
            if (editingId === record.id) reset();
          }}>Delete</button>}
        </div>
      </div>)}</div> : <p className="site-editor-empty"><span>No custom sections on this page in</span> {language === 'km' ? 'Khmer' : 'English'}.</p>}
    {showForm && <form className="site-editor-section-form" onSubmit={submit}>
      <h3>{editing ? 'Edit section' : 'Add section'}</h3>
      <label>Section type<select value={draft.type} onChange={(event) => updateDraft('type', event.target.value)}>
        <option value="text">Text</option><option value="image">Image</option><option value="link">Link</option>
      </select></label>
      <label>Heading<input maxLength={160} value={draft.title} onChange={(event) => updateDraft('title', event.target.value)} placeholder="Section heading" /></label>
      <label>Body<textarea rows={4} maxLength={4000} value={draft.body} onChange={(event) => updateDraft('body', event.target.value)} placeholder="Write the page content" /></label>
      {draft.type === 'image' && <>
        <label>Image URL<input value={draft.imageUrl} onChange={(event) => updateDraft('imageUrl', event.target.value)} placeholder="https://example.com/image.jpg" /></label>
        <label>Or upload image<input type="file" accept="image/*" disabled={busy || uploading} onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setUploading(true); setUploadError('');
          try {
            const body = new FormData(); body.append('image', file);
            const result = await requestApi('/api/site-content/image', { method: 'POST', token, body });
            updateDraft('imageUrl', result.data.url);
          } catch (error) { setUploadError(error.message); }
          finally { setUploading(false); event.target.value = ''; }
        }} /></label>
        {uploadError && <p role="alert">{uploadError}</p>}
        {draft.imageUrl && <img className="site-editor-social-preview" src={draft.imageUrl.startsWith('/image/')
          ? `${SITE_API_BASE_URL}${draft.imageUrl}` : draft.imageUrl} alt="Section preview" />}
      </>}
      {draft.type === 'link' && <div className="site-editor-inline">
        <label>Link label<input maxLength={100} value={draft.linkLabel} onChange={(event) => updateDraft('linkLabel', event.target.value)} placeholder="Learn more" /></label>
        <label>Link URL<input value={draft.linkUrl} onChange={(event) => updateDraft('linkUrl', event.target.value)} placeholder="/contact" /></label>
      </div>}
      <div className="site-editor-actions">
        <button type="submit" disabled={busy || uploading || !draft.title.trim() && !draft.body.trim()
          || draft.type === 'image' && !draft.imageUrl.trim()
          || draft.type === 'link' && (!draft.linkUrl.trim() || !draft.linkLabel.trim())}>{editing ? 'Save changes' : 'Create section'}</button>
        <button type="button" className="site-editor-secondary" onClick={reset}>Cancel</button>
      </div>
    </form>}
  </section>;
}
