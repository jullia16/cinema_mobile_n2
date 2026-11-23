import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/filmes', icon: 'film', label: 'Filmes' },
  { to: '/salas', icon: 'door-open', label: 'Salas' },
  { to: '/sessoes', icon: 'calendar-event', label: 'Sessões' },
  { to: '/ingressos', icon: 'ticket-perforated', label: 'Ingressos' },
  { to: '/lanches', icon: 'cup-straw', label: 'Lanches' },
];

export function AppNavbar() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, email, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm sticky-top">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/" onClick={() => setOpen(false)}>
          <i className="bi bi-camera-reels-fill me-2 text-warning" />
          CineWeb
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          aria-label="Abrir menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse${open ? ' show' : ''}`}>
          <ul className="navbar-nav me-auto">
            {links.map((l) => (
              <li className="nav-item" key={l.to}>
                <NavLink className="nav-link" to={l.to} onClick={() => setOpen(false)}>
                  <i className={`bi bi-${l.icon} me-1`} />
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="d-flex align-items-center gap-2 py-2 py-lg-0">
            {isAuthenticated ? (
              <>
                <span className="text-white-50 small text-truncate" style={{ maxWidth: 220 }}>
                  <i className="bi bi-person-circle me-1" />
                  {email}
                </span>
                <button
                  className="btn btn-outline-light btn-sm"
                  onClick={() => {
                    logout();
                    setOpen(false);
                    navigate('/');
                  }}
                >
                  <i className="bi bi-box-arrow-right me-1" />
                  Sair
                </button>
              </>
            ) : (
              <Link className="btn btn-warning btn-sm" to="/login" onClick={() => setOpen(false)}>
                <i className="bi bi-box-arrow-in-right me-1" />
                Entrar
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
