import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { ListPage } from './pages/ListPage';
import { DetailPage } from './pages/DetailPage';
import { LoginPage } from './pages/LoginPage';
import { StartPage } from './pages/StartPage';
import { MePage } from './pages/MePage';
import { CreatePage } from './pages/CreatePage';

const OPEN_PATHS = ['/start', '/login'];

export function App() {
  const { me, loading, failed } = useAuth();
  const { pathname } = useLocation();

  if (loading) return <p className="empty shell">読み込んでいます</p>;
  if (failed)
    return <p className="notice notice-error shell">サーバーにつながりませんでした。時間をおいて開き直してください。</p>;
  if (me && !me.profile_completed && !OPEN_PATHS.includes(pathname)) return <Navigate to="/start" replace />;

  return (
    <div className="shell">
      <header className="masthead">
        <Link to="/" className="wordmark">
          questionapp
        </Link>
        {me?.profile_completed && (
          <nav className="nav">
            <NavLink to="/new" className="nav-cta">
              質問をつくる
            </NavLink>
            <NavLink to="/me" className="nav-link">
              {me.display_name}
            </NavLink>
          </nav>
        )}
      </header>
      <main>
        <Routes>
          <Route path="/" element={<ListPage />} />
          <Route path="/q/:id" element={<DetailPage />} />
          <Route path="/start" element={<StartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/me" element={<MePage />} />
          <Route path="/new" element={<CreatePage />} />
          <Route path="*" element={<p className="empty">このページはありません。</p>} />
        </Routes>
      </main>
    </div>
  );
}
