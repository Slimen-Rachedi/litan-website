import { Route, Routes, Link } from 'react-router-dom';
import Layout from './components/Layout';
import { useLang } from './context/LangContext';
import Home from './pages/public/Home';
import { About, Contact } from './pages/public/About';
import { TeamsList, TeamDetail } from './pages/public/Teams';
import { MembersList, MemberDetail } from './pages/public/Members';
import { PublicationsList, PublicationDetail } from './pages/public/Publications';
import { NewsList, NewsDetail, Events, ProjectsList, ProjectDetail, EquipmentList, EquipmentDetail, Links } from './pages/public/Content';
import { OffersList, OfferDetail } from './pages/public/Offers';
import Search from './pages/public/Search';
import { Login, Activate } from './pages/public/Auth';
import MemberLayout, { RequireAuth } from './pages/member/MemberLayout';
import Profile, { Password } from './pages/member/Profile';
import MyPublications from './pages/member/MyPublications';
import MyOffers, { OfferReview } from './pages/member/Offers';
import { TeamManage, TeamContent } from './pages/member/Team';
import { AdminLayout, Dashboard, Users, TeamsAdmin, Messages, SettingsPage } from './pages/admin/Admin';
import Notifications from './pages/member/Notifications';
import EventLog from './pages/admin/EventLog';

function NotFound() {
  const { t } = useLang();
  return (
    <div className="container section center">
      <h1>404</h1>
      <p>Page introuvable / Page not found.</p>
      <Link to="/" className="btn">{t('nav.home')}</Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Vitrine publique */}
        <Route index element={<Home />} />
        <Route path="laboratoire" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="equipes" element={<TeamsList />} />
        <Route path="equipes/:slug" element={<TeamDetail />} />
        <Route path="membres" element={<MembersList />} />
        <Route path="membres/:id" element={<MemberDetail />} />
        <Route path="publications" element={<PublicationsList />} />
        <Route path="publications/:id" element={<PublicationDetail />} />
        <Route path="actualites" element={<NewsList />} />
        <Route path="actualites/:id" element={<NewsDetail />} />
        <Route path="agenda" element={<Events />} />
        <Route path="projets" element={<ProjectsList />} />
        <Route path="projets/:id" element={<ProjectDetail />} />
        <Route path="equipements" element={<EquipmentList />} />
        <Route path="equipements/:id" element={<EquipmentDetail />} />
        <Route path="offres" element={<OffersList />} />
        <Route path="offres/:id" element={<OfferDetail />} />
        <Route path="liens" element={<Links />} />
        <Route path="recherche" element={<Search />} />
        <Route path="connexion" element={<Login />} />
        <Route path="activation/:token" element={<Activate />} />

        {/* Espace membres */}
        <Route path="espace" element={<RequireAuth><MemberLayout /></RequireAuth>}>
          <Route index element={<Profile />} />
          <Route path="publications" element={<MyPublications />} />
          <Route path="offres" element={<MyOffers />} />
          <Route path="equipe/:id" element={<TeamManage />} />
          <Route path="contenus" element={<TeamContent />} />
          <Route path="validation" element={<OfferReview />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="mot-de-passe" element={<Password />} />
        </Route>

        {/* Administration (directeur / administrateur) */}
        <Route path="admin" element={<RequireAuth staff><AdminLayout /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="comptes" element={<Users />} />
          <Route path="equipes" element={<TeamsAdmin />} />
          <Route path="contenus" element={<TeamContent staffLinks />} />
          <Route path="offres" element={<OfferReview />} />
          <Route path="messages" element={<Messages />} />
          <Route path="journal" element={<EventLog />} />
          <Route path="reglages" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
