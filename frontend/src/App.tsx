import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Overview from './pages/Overview';
import Concentration from './pages/Concentration';
import Archetypes from './pages/Archetypes';
import MCO from './pages/MCO';
import Divergence from './pages/Divergence';
import Explorer from './pages/Explorer';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Overview />} />
          <Route path="/concentration" element={<Concentration />} />
          <Route path="/archetypes" element={<Archetypes />} />
          <Route path="/mco" element={<MCO />} />
          <Route path="/divergence" element={<Divergence />} />
          <Route path="/explorer" element={<Explorer />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
