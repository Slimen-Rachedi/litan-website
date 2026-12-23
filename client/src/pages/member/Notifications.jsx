import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Empty } from '../../components/ui';
import { notifIcon, timeAgo, notifyChanged } from '../../components/NotificationBell';

/** Page « Mes notifications » : liste complète, filtre, lecture, préférence e-mail. */
export default function Notifications() {
  const { t, lang, fmtDate } = useLang();
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { data, loading, error, reload } = useFetch(`/notifications?limit=100${unreadOnly ? '&unread=1' : ''}`);
  const profile = useFetch('/users/me/profile');

  const done = () => { reload(); notifyChanged(); };
  const mark = async (n, read = true) => { await api.patch(`/notifications/${n._id}/read`, { read }); done(); };
  const remove = async (n) => { await api.del(`/notifications/${n._id}`); done(); };
  const readAll = async () => { await api.post('/notifications/read-all'); done(); };
  const open = async (n) => { if (!n.read) await mark(n); if (n.link) navigate(n.link); };
  const toggleEmail = async (v) => { await api.put('/users/me/profile', { notifyByEmail: v }); profile.reload(); };

  return (
    <>
      <div className="dash-head">
        <h1>{t('notif.title')}</h1>
        <div className="row-inline">
          <div className="tabs">
            <button className={!unreadOnly ? 'active' : ''} onClick={() => setUnreadOnly(false)}>{t('common.allF')}</button>
            <button className={unreadOnly ? 'active' : ''} onClick={() => setUnreadOnly(true)}>{t('notif.unread')}{data?.unread ? ` (${data.unread})` : ''}</button>
          </div>
          {data?.unread > 0 && <button className="btn btn-small btn-ghost" onClick={readAll}>{t('notif.readAll')}</button>}
        </div>
      </div>

      <div className="panel notif-prefs">
        <label className="row-inline">
          <input type="checkbox" checked={profile.data?.notifyByEmail !== false} onChange={(e) => toggleEmail(e.target.checked)} />
          <span>{t('notif.emailPref')}</span>
        </label>
        <small className="muted">{data?.emailEnabled ? t('notif.emailOn') : t('notif.emailOff')}</small>
      </div>

      <ErrorBox error={error} />
      {loading ? <Loader /> : !data.items.length ? <Empty>{t('notif.empty')}</Empty> : (
        <ul className="notif-page-list">
          {data.items.map((n) => (
            <li key={n._id} className={`notif-row ${n.read ? '' : 'unread'}`}>
              <span className="notif-icon big">{notifIcon(n.type)}</span>
              <button className="notif-row-main" onClick={() => open(n)}>
                <strong>{n.title}</strong>
                {n.message && <span>{n.message}</span>}
                <small title={fmtDate(n.createdAt, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}>
                  {timeAgo(n.createdAt, lang)}{n.emailSent ? ' · ✉️ e-mail envoyé' : ''}
                </small>
              </button>
              <div className="actions">
                <button className="btn btn-small btn-ghost" onClick={() => mark(n, !n.read)}>{n.read ? t('notif.markUnread') : t('notif.markRead')}</button>
                <button className="btn-icon" onClick={() => remove(n)} aria-label={t('common.delete')}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
