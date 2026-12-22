import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from './LanguageContext';
import { SITE_API_BASE_URL, loadSiteRecords, pageScope, siteRecords } from '../siteContent';
import './siteSections.css';

const readSection = (record) => {
  try { return JSON.parse(record.value); }
  catch { return null; }
};

export default function SiteSections() {
  const location = useLocation();
  const { language } = useLanguage();
  const [records, setRecords] = useState(siteRecords);

  useEffect(() => {
    const update = () => setRecords([...siteRecords()]);
    window.addEventListener('site-content-changed', update);
    loadSiteRecords().catch(() => {});
    return () => window.removeEventListener('site-content-changed', update);
  }, []);

  const scope = pageScope();
  const sections = records.filter((item) => item.scope === scope && item.kind === 'section'
    && item.language === language).map((item) => ({ id: item.id, ...readSection(item) }))
    .filter((item) => ['text', 'image', 'link'].includes(item.type));
  if (!sections.length) return null;

  return <section className="cms-custom-sections" aria-label="Additional page content" key={`${location.pathname}${location.search}`}>
    {sections.map((item) => <article className={`cms-custom-section cms-custom-section-${item.type}`} key={item.id}>
      <div className="cms-custom-section-copy">
        {item.title && <h2>{item.title}</h2>}
        {item.body && <p>{item.body}</p>}
        {item.type === 'link' && <a href={item.linkUrl}>{item.linkLabel}<span aria-hidden="true"> →</span></a>}
      </div>
      {item.type === 'image' && <img src={item.imageUrl.startsWith('/image/')
        ? `${SITE_API_BASE_URL}${item.imageUrl}` : item.imageUrl} alt={item.title || ''} loading="lazy" />}
    </article>)}
  </section>;
}
