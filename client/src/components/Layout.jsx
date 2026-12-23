import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { Avatar } from './ui';
import NotificationBell from './NotificationBell';

function Logo() {
  return (
    <Link to="/" className="logo" aria-label="LITAN – accueil">
      <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="var(--primary)" />
        <circle cx="20" cy="22" r="5" fill="var(--accent)" />
        <circle cx="44" cy="22" r="5" fill="#fff" />
        <circle cx="32" cy="44" r="5" fill="var(--accent)" />
        <path d="M20 22L44 22L32 44Z" fill="none" stroke="#fff" strokeWidth="2.5" />
      </svg>
      <span>
        <strong>LITAN</strong>
        <small>ESTIN</small>
      </span>
    </Link>
  );
}

export default function Layout() {
  const { t, lang, setLang } = useLang();
  const { user, logout, isStaff } = useAuth();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const nav = [
    ['/laboratoire', 'about'],
    ['/equipes', 'teams'],
    ['/membres', 'members'],
    ['/publications', 'publications'],
    ['/projets', 'projects'],
    ['/equipements', 'equipment'],
    ['/actualites', 'news'],
    ['/agenda', 'events'],
    ['/offres', 'offers']
  ];

  const onSearch = (e) => {
    e.preventDefault();
    if (q.trim().length >= 2) navigate(`/recherche?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <a href="#main" className="skip-link">
        Aller au contenu
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <Logo />
          <button className="burger" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t('nav.menu')}>
            <span />
            <span />
            <span />
          </button>
          <div className={`header-panel ${open ? 'open' : ''}`}>
            <nav className="main-nav">
              {nav.map(([to, key]) => (
                <NavLink key={to} to={to}>
                  {t(`nav.${key}`)}
                </NavLink>
              ))}
            </nav>
            <div className="header-tools">
              <form onSubmit={onSearch} className="search-box" role="search">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('nav.search')} aria-label={t('common.search')} />
              </form>
              <button className="lang-switch" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} aria-label="Changer de langue">
                {lang === 'fr' ? 'EN' : 'FR'}
              </button>
              {user ? (
                <div className="user-menu">
                  <NotificationBell />
                  <Link to="/espace" className="user-chip">
                    <Avatar user={user} size={30} />
                    <span>{user.firstName}</span>
                  </Link>
                  {isStaff && (
                    <Link to="/admin" className="btn btn-small btn-ghost">
                      {t('nav.admin')}
                    </Link>
                  )}
                  <button className="btn btn-small btn-ghost" onClick={() => logout().then(() => navigate('/'))}>
                    {t('nav.logout')}
                  </button>
                </div>
              ) : (
                <Link to="/connexion" className="btn btn-small">
                  {t('nav.login')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <main id="main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <Logo />
            <p className="footer-text">{t('footer.privacy')}</p>
          </div>
          <div>
            <h4>{t('nav.about')}</h4>
            <Link to="/laboratoire">{t('nav.about')}</Link>
            <Link to="/equipes">{t('nav.teams')}</Link>
            <Link to="/membres">{t('nav.members')}</Link>
            <Link to="/projets">{t('nav.projects')}</Link>
          </div>
          <div>
            <h4>{t('nav.publications')}</h4>
            <Link to="/publications">{t('nav.publications')}</Link>
            <Link to="/agenda">{t('nav.events')}</Link>
            <Link to="/offres">{t('nav.offers')}</Link>
            <Link to="/liens">{t('nav.links')}</Link>
          </div>
          <div>
            <h4>{t('nav.contact')}</h4>
            <Link to="/contact">{t('nav.contact')}</Link>
            <a href="https://www.estin.dz" target="_blank" rel="noreferrer">
              estin.dz
            </a>
          </div>
        </div>
        <div className="container footer-bottom">
          © {new Date().getFullYear()} LITAN – ESTIN. {t('footer.rights')}.
        </div>
      </footer>
    </>
  );
}
