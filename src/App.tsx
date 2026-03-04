import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import KategorienPage from '@/pages/KategorienPage';
import ProduktePage from '@/pages/ProduktePage';
import TeilnehmerPage from '@/pages/TeilnehmerPage';
import BestellungenPage from '@/pages/BestellungenPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="kategorien" element={<KategorienPage />} />
          <Route path="produkte" element={<ProduktePage />} />
          <Route path="teilnehmer" element={<TeilnehmerPage />} />
          <Route path="bestellungen" element={<BestellungenPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}