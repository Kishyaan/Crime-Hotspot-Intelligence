import { NavLink, Outlet } from 'react-router-dom';

const NAV = [
  ['/', '◉', 'Overview'],
  ['/concentration', '▣', 'Concentration'],
  ['/archetypes', '❖', 'Archetypes'],
  ['/mco', '◴', 'MCO Impact'],
  ['/divergence', '⇅', 'Divergence'],
  ['/explorer', '⌕', 'Explorer'],
] as const;

export default function DashboardLayout() {
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <div className="mark">CHI</div>
          <div><h1>Crime Hotspot<br />Intelligence</h1><span>Malaysia · 2016–2023</span></div>
        </div>
        <nav className="nav">
          {NAV.map(([to, ic, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <span style={{ width: 18, textAlign: 'center' }}>{ic}</span>{label}
            </NavLink>
          ))}
        </nav>
        <div className="foot">Source: data.gov.my open crime data<br />Recorded crime ≠ actual crime</div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
