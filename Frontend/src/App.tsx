import { Link, Route, Routes } from 'react-router-dom';
import { AppNavbar } from './components/AppNavbar';
import { HomePage } from './pages/HomePage';
import { MoviesPage } from './pages/MoviesPage';
import { RoomsPage } from './pages/RoomsPage';
import { SessionsPage } from './pages/SessionsPage';
import { TicketsPage } from './pages/TicketsPage';
import { LoginPage } from './pages/LoginPage';
import { FoodsPage } from './pages/FoodsPage';

function NotFound() {
  return (
    <div className="text-center py-5">
      <i className="bi bi-question-octagon fs-1 text-body-secondary" />
      <h1 className="h4 mt-3">Página não encontrada</h1>
      <Link to="/" className="btn btn-primary mt-2">Voltar ao início</Link>
    </div>
  );
}

export default function App() {
  return (
    <>
      <AppNavbar />
      <main className="container py-4">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/filmes" element={<MoviesPage />} />
          <Route path="/salas" element={<RoomsPage />} />
          <Route path="/sessoes" element={<SessionsPage />} />
          <Route path="/ingressos" element={<TicketsPage />} />
          <Route path="/lanches" element={<FoodsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
