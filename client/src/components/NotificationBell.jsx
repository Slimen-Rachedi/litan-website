import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../context/LangContext';

/** Icône selon la famille d'événement à l'origine de la notification. */
export const notifIcon = (type = '') =>
  ({ user: '👤', team: '👥', offer: '📝', application: '📨', publication: '📄', event: '📅', contact: '✉️', news: '📰' }[type.split('.')[0]] || '🔔');

/** Prévient la cloche qu'une notification a changé ailleurs dans le site. */
export const notifyChanged = () => window.dispatchEvent(new Event('litan:notifications'));

export function timeAgo(date, lang) {
  const s = Math.max(1, Math.round((Date.now() - new Date(date)) / 1000));
  const rtf = new Intl.RelativeTimeFormat(lang === 'en' ? 'en' : 'fr', { numeric: 'auto' });
  if (s < 60) return rtf.format(-s, 'second');
  if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  return rtf.format(-Math.round(s / 86400), 'day');
}

/**
 * Cloche de notifications (en-tête) : badge du nombre de non lues,
 * liste déroulante des dernières notifications, rafraîchie toutes les 60 s.
 */
export default function NotificationBell() {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ items: [], unread: 0 });
  const ref = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const load = useCallback(() => api.get('/notifications?limit=8').then(setData).catch(() => {}), []);

  useEffect(() => {
    load();
    const id = setInterval(load, 60000);
    window.addEventListener('litan:notifications', load);
    return () => {
      clearInterval(id);
      window.removeEventListener('litan:notifications', load);
    };
  }, [load, pathname]);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const openItem = async (n) => {
    if (!n.read) await api.patch(`/notifications/${n._id}/read`, {}).catch(() => {});
    setOpen(false);
    load();
    if (n.link) navigate(n.link);
  };
  const readAll = async () => {
    await api.post('/notifications/read-all');
    load();
  };

  return (
    <div className="notif" ref={ref}>
      <button className="notif-btn" onClick={() => setOpen(!open)} aria-label={t('notif.title')} aria-expanded={open}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-1.7 1.7A1 1 0 0 0 4 19.4h16a1 1 0 0 0 .7-1.7Z" />
        </svg>
        {data.unread > 0 && <span className="notif-badge">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="notif-panel" role="dialog">
          <div className="notif-head">
            <strong>{t('notif.title')}</strong>
            {data.unread > 0 && <button className="link-btn" onClick={readAll}>{t('notif.readAll')}</button>}
          </div>
          {!data.items.length ? (
            <p className="notif-empty">{t('notif.empty')}</p>
          ) : (
            <ul className="notif-list">
              {data.items.map((n) => (
                <li key={n._id}>
                  <button className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
                    <span className="notif-icon">{notifIcon(n.type)}</span>
                    <span className="notif-text">
                      <strong>{n.title}</strong>
                      {n.message && <small>{n.message}</small>}
                      <em>{timeAgo(n.createdAt, lang)}</em>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link to="/espace/notifications" className="notif-all" onClick={() => setOpen(false)}>{t('notif.seeAll')} →</Link>
        </div>
      )}
    </div>
  );
}
