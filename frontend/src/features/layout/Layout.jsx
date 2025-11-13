import { Link, NavLink } from 'react-router-dom';
import Footer from '../../components/Footer.jsx';

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Telemetry', to: '/telemetry' },
  { label: 'Tracks', to: '/tracks' },
  { label: 'Comparison', to: '/comparison' },
  { label: 'Strategy', to: '/strategy' },
  { label: 'Settings', to: '/settings' }
];

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-white text-text">
      <header className="sticky top-0 z-30 bg-white/70 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white px-5 sm:px-8 py-4 text-slate-900 shadow-lg shadow-blue-500/5">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2 sm:gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-sm font-semibold text-white shadow">
                  RQ
                </span>
                <span className="text-lg font-semibold tracking-tight">RaceIQ</span>
              </Link>
              <nav className="hidden items-center gap-3 text-sm font-medium md:flex">
                {navItems.map((item) => (
                  <NavLink
                    key={`${item.to}-${item.label}`}
                    to={item.to}
                    className={({ isActive }) =>
                      `rounded-xl px-3 py-2 transition-colors duration-200 ${
                        isActive
                          ? 'bg-blue-50 text-blue-600 shadow-sm'
                          : 'text-slate-500 hover:text-slate-900'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/insights"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow transition hover:shadow-blue-500/40"
              >
                Try for free
                <span aria-hidden="true">»</span>
              </Link>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-16 pt-10">{children}</main>
      <Footer />
    </div>
  );
}
