import { useState } from 'react';
import { requestApi } from '../dashboardApi';
import { SITE_API_BASE_URL } from '../../frontend/siteContent';

const readFont = (record) => {
  try { return JSON.parse(record.value); }
  catch { return { name: '', url: '' }; }
};

function FontItem({ record, token, run, save, deleteRecord, canUpdate, canDelete, busy, selected, onDeleted }) {
  const current = readFont(record);
  const [name, setName] = useState(current.name);
  const [fontFile, setFontFile] = useState(null);
  const [error, setError] = useState('');
  const changed = name.trim() !== current.name || Boolean(fontFile);
  const family = `SiteFont-${record.contentKey.slice('font:'.length)}`;
  const extension = current.url.match(/\.(woff2?|ttf|otf)$/i)?.[1]?.toLowerCase();
  const format = extension === 'woff2' ? 'woff2' : extension === 'woff' ? 'woff' : extension === 'otf' ? 'opentype' : 'truetype';
  const uses = selected;

  const uploadReplacement = async () => {
    if (!fontFile || !name.trim()) return;
    setError('');
    const body = new FormData();
    body.append('name', name.trim());
    body.append('font', fontFile);
    const updated = await run(() => requestApi(`/api/site-content/font/${record.id}`, {
      method: 'PUT', token, body, timeoutMs: 120_000,
    }), 'Font updated.');
    if (updated) setFontFile(null);
  };

  const saveName = async () => {
    const updated = await run(() => save({ scope: 'global', contentKey: record.contentKey,
      language: 'all', kind: 'font', value: JSON.stringify({ ...current, name: name.trim() }) }), 'Font name updated.');
    if (!updated) setError('Unable to save the font name.');
  };

  return <article className="site-editor-font-item">
    {extension && /^\/site-font\/[a-f0-9-]+\.(woff2?|ttf|otf)$/i.test(current.url)
      && <style>{`@font-face{font-family:${JSON.stringify(family)};src:url(${JSON.stringify(`${SITE_API_BASE_URL}${current.url}`)}) format(${JSON.stringify(format)});font-style:normal;font-weight:400;font-display:swap}`}</style>}
    <div className="site-editor-font-sample" style={{ fontFamily: `${JSON.stringify(family)}, sans-serif` }}>
      <strong>{name || current.name}</strong><span>SchneiTec Trading · ខ្មែរ ២០២៦</span>
    </div>
    <label>Font name<input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} /></label>
    <small className="site-editor-font-file">{current.url.split('/').pop()}</small>
    <label>Replace font file (WOFF2, WOFF, TTF, OTF)
      <input type="file" accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
        disabled={!canUpdate || busy} onChange={(event) => setFontFile(event.target.files?.[0] || null)} />
    </label>
    {fontFile && <small>{fontFile.name}</small>}
    {error && <p role="alert" className="site-editor-media-error">{error}</p>}
    <div className="site-editor-actions">
      {!fontFile && <button type="button" disabled={!canUpdate || busy || !name.trim() || !changed} onClick={saveName}>Update name</button>}
      {fontFile && <button type="button" disabled={!canUpdate || busy || !name.trim()} onClick={uploadReplacement}>Update font</button>}
      {uses && <span className="site-editor-count">In use</span>}
      <button type="button" className="site-editor-danger" disabled={!canDelete || busy}
        onClick={() => {
          if (!window.confirm('Delete this font? Any language using it will return to its default font.')) return;
          run(() => deleteRecord(record.id), 'Font deleted.')
            .then((deleted) => { if (deleted) onDeleted(record.contentKey.slice('font:'.length)); });
        }}>Delete font</button>
    </div>
  </article>;
}

export default function FontLibrary({ records, token, run, save, deleteRecord, canCreate, canUpdate, canDelete,
  busy, selectedFont, setSelectedFont, language }) {
  const [name, setName] = useState('');
  const [fontFile, setFontFile] = useState(null);
  const [error, setError] = useState('');
  const fonts = records.filter((record) => record.kind === 'font' && record.scope === 'global' && record.language === 'all');
  const usages = records.filter((record) => record.scope === 'global' && record.contentKey === 'fontFamily');

  const createFont = async (event) => {
    event.preventDefault();
    if (!fontFile || !name.trim()) return;
    setError('');
    const body = new FormData();
    body.append('name', name.trim());
    body.append('font', fontFile);
    const created = await run(() => requestApi('/api/site-content/font', { method: 'POST', token, body, timeoutMs: 120_000 }), 'Font added.');
    if (created) { setName(''); setFontFile(null); }
  };

  const restoreBuiltInIfSelected = (contentKey) => {
    if (selectedFont === `custom:${contentKey.slice('font:'.length)}`) setSelectedFont(language === 'km' ? 'khmer' : 'system');
  };

  return <section className="site-editor-card site-editor-font-library">
    <div className="site-editor-card-heading"><div><span className="site-editor-kicker">FONT LIBRARY</span><h2>Custom fonts</h2></div><span className="site-editor-count">{fonts.length} fonts</span></div>
    <p>Upload WOFF2, WOFF, TTF, or OTF files up to 30 MB. Added fonts appear in the site font selector.</p>
    <form className="site-editor-font-create" onSubmit={createFont}>
      <label>New font name<input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="e.g. Khmer Sans" /></label>
      <label>Font file<input type="file" accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf" disabled={!canCreate || busy}
        onChange={(event) => setFontFile(event.target.files?.[0] || null)} /></label>
      {fontFile && <small>{fontFile.name}</small>}
      {error && <p role="alert" className="site-editor-media-error">{error}</p>}
      <button type="submit" disabled={!canCreate || busy || !name.trim() || !fontFile}>Add font</button>
    </form>
    {fonts.length > 0 ? <div className="site-editor-font-list">{fonts.map((record) => <FontItem key={record.id}
      record={record} token={token} run={run} save={save} deleteRecord={deleteRecord}
      canUpdate={canUpdate} canDelete={canDelete} busy={busy}
      selected={usages.some((item) => item.value === `custom:${record.contentKey.slice('font:'.length)}`)}
      onDeleted={restoreBuiltInIfSelected} />)}</div>
      : <p className="site-editor-empty">No custom fonts yet. Add a font file above.</p>}
  </section>;
}
