import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fileUrl } from '../api';
import { useLang } from '../context/LangContext';

/** Charge une ressource API ; se recharge quand `url` change. */
export function useFetch(url, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(!!url);

  const load = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    setError(null);
    try {
      setData(await api.get(url));
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}

export function Loader() {
  const { t } = useLang();
  return (
    <div className="loader" role="status">
      <span className="spinner" /> {t('common.loading')}
    </div>
  );
}

export function ErrorBox({ error }) {
  if (!error) return null;
  return <div className="alert alert-error">{error.message || String(error)}</div>;
}

export function Empty({ children }) {
  const { t } = useLang();
  return <p className="empty">{children || t('common.none')}</p>;
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-header">
      <div className="container">
        <h1>{title}</h1>
        {subtitle && <p className="lead">{subtitle}</p>}
        {children}
      </div>
    </header>
  );
}

export function Avatar({ user, size = 48 }) {
  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase();
  return user?.photo ? (
    <img className="avatar" src={fileUrl(user.photo)} alt="" style={{ width: size, height: size }} />
  ) : (
    <span className="avatar avatar-initials" style={{ width: size, height: size, fontSize: size / 2.6 }}>
      {initials || '?'}
    </span>
  );
}

export function Tag({ children, tone = '' }) {
  return <span className={`tag ${tone}`}>{children}</span>;
}

export function Card({ to, image, title, meta, children, footer }) {
  const inner = (
    <>
      {image && <div className="card-img" style={{ backgroundImage: `url(${fileUrl(image)})` }} />}
      <div className="card-body">
        {meta && <div className="card-meta">{meta}</div>}
        {title && <h3 className="card-title">{title}</h3>}
        {children}
      </div>
      {footer && <div className="card-footer">{footer}</div>}
    </>
  );
  return to ? (
    <Link to={to} className="card card-link">
      {inner}
    </Link>
  ) : (
    <div className="card">{inner}</div>
  );
}

/** Ligne de publication (format bibliographique court). */
export function PubItem({ pub, showTeams = true }) {
  const { t } = useLang();
  return (
    <li className="pub-item">
      <div className="pub-meta">
        <Tag tone="tag-type">{t(`pubs.types.${pub.type}`)}</Tag>
        <span className="pub-year">{pub.year}</span>
        {showTeams && pub.teams?.map((tm) => (
          <Link key={tm._id || tm} to={`/equipes/${tm.slug || ''}`} className="tag tag-team">
            {tm.acronym || tm.name}
          </Link>
        ))}
      </div>
      <Link to={`/publications/${pub._id}`} className="pub-title">
        {pub.title}
      </Link>
      <div className="pub-authors">
        {pub.authors?.map((a, i) => (
          <span key={i}>
            {i > 0 && ', '}
            {a.user ? <Link to={`/membres/${a.user._id || a.user}`}>{a.name}</Link> : a.name}
          </span>
        ))}
      </div>
      {pub.venue && <div className="pub-venue">{pub.venue}</div>}
      {pub.doi && (
        <a className="pub-doi" href={`https://doi.org/${pub.doi}`} target="_blank" rel="noreferrer">
          doi:{pub.doi}
        </a>
      )}
    </li>
  );
}

/** Diagramme en barres horizontales, sans dépendance. */
export function BarChart({ data = [], color = 'var(--primary)' }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <Empty />;
  return (
    <div className="barchart">
      {data.map((d) => (
        <div className="bar-row" key={d.label}>
          <span className="bar-label">{d.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(d.value / max) * 100}%`, background: color }} />
          </span>
          <span className="bar-value">{d.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Sélecteur public / membres / privé. */
export function VisibilitySelect({ value, onChange, allowPrivate = true }) {
  const { t } = useLang();
  return (
    <select className={`vis-select vis-${value}`} value={value || 'public'} onChange={(e) => onChange(e.target.value)} aria-label="visibilité">
      <option value="public">🌐 {t('common.public')}</option>
      <option value="internal">👥 {t('common.internal')}</option>
      {allowPrivate && <option value="private">🔒 {t('common.private')}</option>}
    </select>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn-icon" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
