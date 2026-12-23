import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { Loader } from '../../components/ui';

/** Protège une zone : connexion obligatoire (et rôle direction si `staff`). */
export function RequireAuth({ staff, children }) {
  const { user, loading, isStaff } = useAuth();
  const loc = useLocation();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/connexion" state={{ from: loc.pathname }} replace />;
  if (staff && !isStaff) return <Navigate to="/espace" replace />;
  return children;
}

export default function MemberLayout() {
  const { t } = useLang();
  const { user, ledTeams, isEditor } = useAuth();
  return (
    <div className="container dashboard-layout">
      <aside className="side-nav">
        <h3>{t('space.title')}</h3>
        <NavLink end to="/espace">{t('space.profile')}</NavLink>
        <NavLink to="/espace/notifications">{t('notif.title')}</NavLink>
        <NavLink to="/espace/publications">{t('space.myPubs')}</NavLink>
        <NavLink to="/espace/offres">{t('space.myOffers')}</NavLink>
        {ledTeams.map((tm) => (
          <NavLink key={tm._id} to={`/espace/equipe/${tm._id}`}>{t('space.myTeam')} · {tm.name}</NavLink>
        ))}
        {isEditor && <NavLink to="/espace/contenus">{t('space.content')}</NavLink>}
        {isEditor && <NavLink to="/espace/validation">{t('space.review')}</NavLink>}
        <NavLink to="/espace/mot-de-passe">{t('space.password')}</NavLink>
        <NavLink to={`/membres/${user._id}`}>{t('space.viewProfile')} ↗</NavLink>
      </aside>
      <section className="dash-content">
        <Outlet />
      </section>
    </div>
  );
}
