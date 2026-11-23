import { Link } from 'react-router-dom';
import { moviesApi, roomsApi, sessionsApi } from '../api/services';
import { useApi } from '../hooks/useApi';
import { formatDateTime } from '../format';
import { ErrorAlert } from '../components/ui';

export function HomePage() {
  const movies = useApi(moviesApi.list);
  const rooms = useApi(roomsApi.list);
  const sessions = useApi(sessionsApi.list);

  const now = Date.now();
  const upcoming = sessions.data?.filter((s) => new Date(s.date).getTime() >= now).slice(0, 5) ?? [];
  const error = movies.error ?? rooms.error ?? sessions.error;

  const stats = [
    { to: '/filmes', icon: 'film', label: 'Filmes', value: movies.data?.length, color: 'primary' },
    { to: '/salas', icon: 'door-open', label: 'Salas', value: rooms.data?.length, color: 'success' },
    { to: '/sessoes', icon: 'calendar-event', label: 'Sessões futuras', value: sessions.data ? upcoming.length : undefined, color: 'warning' },
  ];

  return (
    <>
      <div className="p-4 p-md-5 mb-4 rounded-4 hero text-white">
        <h1 className="display-6 fw-bold">
          <i className="bi bi-camera-reels-fill me-2 text-warning" />
          CineWeb
        </h1>
        <p className="lead mb-0">Gestão de filmes, salas, sessões e venda de ingressos.</p>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="row g-3 mb-4">
        {stats.map((s) => (
          <div className="col-md-4" key={s.to}>
            <Link to={s.to} className="card shadow-sm text-decoration-none h-100 stat-card">
              <div className="card-body d-flex align-items-center gap-3">
                <div className={`rounded-3 p-3 bg-${s.color}-subtle text-${s.color}-emphasis`}>
                  <i className={`bi bi-${s.icon} fs-3`} />
                </div>
                <div>
                  <div className="fs-3 fw-bold">{s.value ?? '–'}</div>
                  <div className="text-body-secondary">{s.label}</div>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <div className="card shadow-sm">
        <div className="card-header fw-semibold">
          <i className="bi bi-clock-history me-2" />
          Próximas sessões
        </div>
        <ul className="list-group list-group-flush">
          {upcoming.length === 0 && <li className="list-group-item text-body-secondary">Nenhuma sessão futura agendada.</li>}
          {upcoming.map((s) => (
            <li className="list-group-item d-flex justify-content-between flex-wrap gap-2" key={s.id}>
              <span className="fw-semibold">{s.movie.title}</span>
              <span className="text-body-secondary small">
                Sala {s.room.number} · {formatDateTime(s.date)}
              </span>
            </li>
          ))}
        </ul>
        <div className="card-footer text-end">
          <Link to="/sessoes" className="btn btn-sm btn-outline-primary">
            Ver todas <i className="bi bi-arrow-right" />
          </Link>
        </div>
      </div>
    </>
  );
}
