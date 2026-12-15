import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox } from '../../components/ui';
import { useTeamsOptions } from '../../components/Form';

/** Formulaire de demande d'accès affiché après une connexion Google « en attente ». */
function AccessRequest({ pending }) {
  const { t } = useLang();
  const teams = useTeamsOptions();
  const [form, setForm] = useState({
    firstName: pending.user.firstName, lastName: pending.user.lastName,
    category: 'enseignant-chercheur', memberType: 'permanent', team: '', message: ''
  });
  const [sent, setSent] = useState(pending.alreadyRequested);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/request-access', { ...form, requestToken: pending.requestToken });
      setSent(true);
    } catch (e2) {
      setErr(e2);
    }
  };

  if (sent) return <div className="alert alert-success">{pending.alreadyRequested ? t('auth.alreadyRequested') : t('auth.pendingSent')}</div>;
  return (
    <form onSubmit={submit} className="form-grid">
      <p className="field-full">{t('auth.pendingText', { domain: pending.domain })}</p>
      <label className="field"><span className="field-label">Prénom</span><input value={form.firstName} onChange={set('firstName')} required /></label>
      <label className="field"><span className="field-label">Nom</span><input value={form.lastName} onChange={set('lastName')} required /></label>
      <label className="field"><span className="field-label">Catégorie</span>
        <select value={form.category} onChange={set('category')}>{Object.keys(t('members.categories')).map((c) => <option key={c} value={c}>{t(`members.categories.${c}`)}</option>)}</select>
      </label>
      <label className="field"><span className="field-label">{t('auth.wantedTeam')}</span>
        <select value={form.team} onChange={set('team')}><option value="">—</option>{teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.name}</option>)}</select>
      </label>
      <label className="field field-full"><span className="field-label">{t('auth.justification')} *</span><textarea rows={3} required value={form.message} onChange={set('message')} /></label>
      <ErrorBox error={err} />
      <div className="form-actions field-full"><button className="btn">{t('common.send')}</button></div>
    </form>
  );
}

export function Login() {
  const { t } = useLang();
  const { user, apply } = useAuth();
  const navigate = useNavigate();
  const { data: cfg, loading } = useFetch('/auth/config');
  const [creds, setCreds] = useState({ email: '', password: '' });
  const [err, setErr] = useState(null);
  const [pending, setPending] = useState(null);

  if (user) return <Navigate to="/espace" replace />;
  if (loading) return <Loader />;

  const done = (data) => {
    apply(data);
    navigate('/espace');
  };

  const onGoogle = async ({ credential }) => {
    setErr(null);
    try {
      const data = await api.post('/auth/google', { credential });
      if (data.status === 'pending') setPending({ ...data, domain: cfg.allowedDomain });
      else done(data);
    } catch (e) {
      setErr(e);
    }
  };

  const onLocal = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      done(await api.post('/auth/login', creds));
    } catch (e2) {
      setErr(e2);
    }
  };

  return (
    <div className="container section auth-page">
      <div className="auth-card">
        <h1>{pending ? t('auth.pendingTitle') : t('auth.title')}</h1>
        <ErrorBox error={err} />
        {pending ? <AccessRequest pending={pending} /> : (
          <>
            <p>{t('auth.google', { domain: cfg.allowedDomain })}</p>
            <div className="google-btn">
              {cfg.googleClientId ? (
                <GoogleOAuthProvider clientId={cfg.googleClientId}>
                  <GoogleLogin onSuccess={onGoogle} onError={() => setErr(new Error('Connexion Google annulée'))} hosted_domain={cfg.allowedDomain} text="signin_with" shape="pill" />
                </GoogleOAuthProvider>
              ) : <div className="alert">{t('auth.noGoogle')}</div>}
            </div>
            <div className="divider"><span>{t('auth.or')}</span></div>
            <h3>{t('auth.external')}</h3>
            <form onSubmit={onLocal} className="form-stack">
              <label className="field"><span className="field-label">{t('common.email')}</span><input type="email" autoComplete="username" required value={creds.email} onChange={(e) => setCreds({ ...creds, email: e.target.value })} /></label>
              <label className="field"><span className="field-label">{t('auth.password')}</span><input type="password" autoComplete="current-password" required value={creds.password} onChange={(e) => setCreds({ ...creds, password: e.target.value })} /></label>
              <button className="btn btn-block">{t('auth.login')}</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function Activate() {
  const { token } = useParams();
  const { t } = useLang();
  const { apply } = useAuth();
  const navigate = useNavigate();
  const { data: inv, loading, error } = useFetch(`/auth/invite/${token}`);
  const [pw, setPw] = useState({ a: '', b: '' });
  const [err, setErr] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (pw.a !== pw.b) return setErr(new Error(t('auth.mismatch')));
    try {
      apply(await api.post('/auth/activate', { token, password: pw.a }));
      navigate('/espace');
    } catch (e2) {
      setErr(e2);
    }
  };

  if (loading) return <Loader />;
  return (
    <div className="container section auth-page">
      <div className="auth-card">
        <h1>{t('auth.activateTitle')}</h1>
        <ErrorBox error={error || err} />
        {inv && (
          <form onSubmit={submit} className="form-stack">
            <p>{inv.firstName} {inv.lastName} — <strong>{inv.email}</strong></p>
            <p className="muted">{t('auth.activateText')}</p>
            <label className="field"><span className="field-label">{t('auth.password')}</span><input type="password" minLength={10} required autoComplete="new-password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></label>
            <label className="field"><span className="field-label">{t('auth.confirm')}</span><input type="password" minLength={10} required autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></label>
            <button className="btn btn-block">{t('common.save')}</button>
          </form>
        )}
      </div>
    </div>
  );
}
