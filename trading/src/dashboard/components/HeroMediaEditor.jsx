import { useState } from 'react';
import { requestApi } from '../dashboardApi';
import { heroMediaKey, heroSlides, resolveHeroMediaUrl } from '../../frontend/NewHome/heroMedia';

const mediaDetails = {
  video: { title: 'Background video', upload: 'Upload MP4 or WebM video', endpoint: '/api/site-content/video', field: 'video', accept: 'video/mp4,video/webm' },
  cover: { title: 'Cover image', upload: 'Upload cover image', endpoint: '/api/site-content/image', field: 'image', accept: 'image/*' },
};

function HeroMediaControl({ type, index, record, token, run, save, deleteRecord, canUpdate, canDelete, busy }) {
  const details = mediaDetails[type];
  const original = heroSlides[index][type === 'video' ? 'video' : 'image'];
  const current = record ? record.value : original;
  const [url, setUrl] = useState(current);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const key = heroMediaKey(index, type);
  const payload = (value) => ({ scope: '/', contentKey: key, language: 'all',
    kind: type === 'video' ? 'media' : 'image', value });
  const changed = url.trim() !== current;
  const saveUrl = () => run(() => save(payload(url.trim())), `${details.title} saved.`);
  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const body = new FormData();
      body.append(details.field, file);
      const result = await requestApi(details.endpoint, { method: 'POST', token, body,
        timeoutMs: type === 'video' ? 300_000 : 120_000 });
      const nextUrl = result.data.url;
      const saved = await run(() => save(payload(nextUrl)), `${details.title} uploaded and saved.`);
      if (saved) setUrl(nextUrl);
    } catch (uploadError) { setError(uploadError.message); }
    finally { setUploading(false); }
  };

  return <div className="site-editor-hero-media-control">
    <div className="site-editor-card-heading"><h3>{details.title}</h3><span className="site-editor-count">{current ? record ? 'Custom' : 'Original' : 'Removed'}</span></div>
    {current ? type === 'video'
      ? <video className="site-editor-hero-media-preview" src={resolveHeroMediaUrl(current)} controls preload="metadata" />
      : <img className="site-editor-hero-media-preview" src={resolveHeroMediaUrl(current)} alt="Current cover" />
      : <p className="site-editor-empty">{type === 'video' ? 'No video on this slide. The cover image is shown instead.' : 'No cover image on this slide.'}</p>}
    <label>{type === 'video' ? 'Video URL' : 'Cover image URL'}
      <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder={type === 'video' ? 'https://example.com/video.mp4' : 'https://example.com/cover.jpg'} />
    </label>
    <div className="site-editor-actions">
      <button type="button" disabled={!canUpdate || busy || uploading || !changed || !url.trim()} onClick={saveUrl}>Save URL</button>
      <span className={`site-editor-save-status${changed ? ' is-dirty' : ''}`}>{changed ? 'Unsaved changes' : 'Saved'}</span>
    </div>
    <label>{details.upload}<input type="file" accept={details.accept} disabled={!canUpdate || busy || uploading}
      onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ''; }} /></label>
    {error && <p role="alert" className="site-editor-media-error">{error}</p>}
    <div className="site-editor-actions">
      {current && <button type="button" className="site-editor-danger" disabled={!canDelete || !canUpdate || busy || uploading}
        onClick={() => run(() => save(payload('')), `${details.title} removed from the page.`)}>Remove {type === 'video' ? 'video' : 'cover'}</button>}
      {record && <button type="button" className="site-editor-secondary" disabled={!canDelete || busy || uploading}
        onClick={() => run(() => deleteRecord(record.id), `Original ${type === 'video' ? 'video' : 'cover'} restored.`)}>Restore original</button>}
    </div>
  </div>;
}

export default function HeroMediaEditor({ slideIndex, setSlideIndex, records, token, run, save, deleteRecord,
  canUpdate, canDelete, busy }) {
  return <section className="site-editor-card site-editor-hero-media">
    <div className="site-editor-card-heading"><div><span className="site-editor-kicker">HOME PAGE</span><h2>Hero video & cover</h2></div></div>
    <p>Choose a slide, then upload a video or cover image. Removing a video shows its cover image. Restore original brings back the built-in file.</p>
    <div className="site-editor-hero-slides" role="group" aria-label="Hero slides">
      {heroSlides.map((slide, index) => <button type="button" key={slide.label}
        className={index === slideIndex ? 'is-active' : ''} aria-pressed={index === slideIndex}
        onClick={() => setSlideIndex(index)}><span><span>Slide</span> {index + 1}</span><small>{slide.label}</small></button>)}
    </div>
    <div className="site-editor-hero-media-grid">
      {['video', 'cover'].map((type) => {
        const record = records.find((item) => item.scope === '/' && item.contentKey === heroMediaKey(slideIndex, type) && item.language === 'all');
        return <HeroMediaControl key={`${slideIndex}:${type}:${record?.id}:${record?.value}`} type={type} index={slideIndex}
          record={record} token={token} run={run} save={save} deleteRecord={deleteRecord}
          canUpdate={canUpdate} canDelete={canDelete} busy={busy} />;
      })}
    </div>
  </section>;
}
