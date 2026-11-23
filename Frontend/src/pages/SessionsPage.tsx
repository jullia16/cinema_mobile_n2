import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { moviesApi, roomsApi, sessionsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { makeSessionSchema, validate } from '../schemas';
import type { FieldErrors, SessionForm } from '../schemas';
import type { Session } from '../types';
import { formatDateTime, formatMoney, toDateTimeLocalInput } from '../format';
import { useToast } from '../components/Toast';
import { SellTicketModal } from '../components/SellTicketModal';
import {
  EditDeleteButtons,
  EmptyState,
  ErrorAlert,
  FieldError,
  FormActions,
  FormCardHeader,
  invalid,
  Loading,
  PageHeader,
  RequireLogin,
  scrollToForm,
} from '../components/ui';

const FORM_ID = 'session-form';

const emptyForm: SessionForm = { movieId: '', roomId: '', date: '', price: '30' };

const toForm = (s: Session): SessionForm => ({
  movieId: String(s.movieId),
  roomId: String(s.roomId),
  date: toDateTimeLocalInput(s.date),
  price: String(s.price),
});

/** Valor mínimo do input datetime-local (agora, no fuso local). */
const nowLocalInput = () => toDateTimeLocalInput(new Date().toISOString());

interface FormProps {
  editing: Session | null;
  onSaved: () => void;
  onCancel: () => void;
}

function SessionFormCard({ editing, onSaved, onCancel }: FormProps) {
  const movies = useApi(moviesApi.list);
  const rooms = useApi(roomsApi.list);
  const initial = editing ? toForm(editing) : emptyForm;
  const [form, setForm] = useState<SessionForm>(initial);
  const [errors, setErrors] = useState<FieldErrors<SessionForm>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const set = (field: keyof SessionForm) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    // na edição, manter a data original (mesmo que já tenha passado) é permitido
    const schema = makeSessionSchema(editing ? initial.date : undefined);
    const { data, errors } = validate(schema, form);
    if (errors) return setErrors(errors);
    setBusy(true);
    try {
      // datetime-local é hora local; enviamos em ISO (UTC) para a API
      const payload = { ...data, date: new Date(data.date).toISOString() };
      if (editing) {
        await sessionsApi.update(editing.id, payload);
        toast('Sessão atualizada!');
      } else {
        await sessionsApi.create(payload);
        toast('Sessão agendada!');
        setForm(emptyForm);
      }
      onSaved();
    } catch (err) {
      toast((err as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  }

  const noMovies = movies.data?.length === 0;
  const noRooms = rooms.data?.length === 0;
  const sold = editing?.tickets.length ?? 0;

  return (
    <form id={FORM_ID} className="card shadow-sm" onSubmit={submit} noValidate>
      <FormCardHeader editing={!!editing} createLabel="Agendar sessão" editLabel={`Editar sessão #${editing?.id}`} />
      <div className="card-body row g-3">
        {(movies.error || rooms.error) && <div className="col-12"><ErrorAlert message={movies.error ?? rooms.error!} /></div>}
        {editing && sold > 0 && (
          <div className="col-12">
            <div className="alert alert-info small mb-0 py-2">
              <i className="bi bi-info-circle me-1" />
              Esta sessão já tem {sold} ingresso(s) vendido(s). Mudar o valor não altera o que já foi pago.
            </div>
          </div>
        )}
        <div className="col-12">
          <label className="form-label" htmlFor="movieId">Filme</label>
          <select id="movieId" className={'form-select' + invalid(errors.movieId)} value={String(form.movieId)} onChange={set('movieId')} disabled={movies.loading}>
            <option value="">{movies.loading ? 'Carregando...' : 'Selecione um filme'}</option>
            {movies.data?.map((m) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>
          <FieldError message={errors.movieId} />
          {noMovies && <div className="form-text">Nenhum filme. <Link to="/filmes">Cadastre um filme</Link>.</div>}
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="roomId">Sala</label>
          <select id="roomId" className={'form-select' + invalid(errors.roomId)} value={String(form.roomId)} onChange={set('roomId')} disabled={rooms.loading}>
            <option value="">{rooms.loading ? 'Carregando...' : 'Selecione uma sala'}</option>
            {rooms.data?.map((r) => (
              <option key={r.id} value={r.id}>
                Sala {r.number}{r.name ? ` · ${r.name}` : ''} ({r.capacity} lugares)
              </option>
            ))}
          </select>
          <FieldError message={errors.roomId} />
          {noRooms && <div className="form-text">Nenhuma sala. <Link to="/salas">Cadastre uma sala</Link>.</div>}
        </div>
        <div className="col-sm-7 col-lg-12 col-xl-7">
          <label className="form-label" htmlFor="date">Data e horário</label>
          <input
            id="date"
            type="datetime-local"
            min={editing ? undefined : nowLocalInput()}
            className={'form-control' + invalid(errors.date)}
            value={form.date}
            onChange={set('date')}
          />
          <FieldError message={errors.date} />
        </div>
        <div className="col-sm-5 col-lg-12 col-xl-5">
          <label className="form-label" htmlFor="price">Valor inteira</label>
          <div className="input-group has-validation">
            <span className="input-group-text">R$</span>
            <input id="price" type="number" min={0} step="0.5" className={'form-control' + invalid(errors.price)} value={String(form.price)} onChange={set('price')} />
          </div>
          <FieldError message={errors.price} />
        </div>
        <div className="col-12">
          <FormActions busy={busy} editing={!!editing} createLabel="Agendar" onCancel={onCancel} />
        </div>
      </div>
    </form>
  );
}

export function SessionsPage() {
  const { data: sessions, error, loading, reload } = useApi(sessionsApi.list);
  const { isAuthenticated } = useAuth();
  const [sellingId, setSellingId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Session | null>(null);
  const toast = useToast();
  const now = Date.now();

  function handleEdit(session: Session) {
    setEditing(session);
    scrollToForm(FORM_ID);
  }

  async function handleDelete(session: Session) {
    const sold = session.tickets.length;
    const extra = sold > 0 ? ` Os ${sold} ingresso(s) vendido(s) também serão removidos.` : '';
    if (!confirm(`Excluir a sessão de "${session.movie.title}" em ${formatDateTime(session.date)}?${extra}`)) return;
    try {
      await sessionsApi.remove(session.id);
      toast('Sessão excluída.');
      if (editing?.id === session.id) setEditing(null);
      void reload();
    } catch (err) {
      toast((err as Error).message, 'danger');
    }
  }

  return (
    <>
      <PageHeader icon="calendar-event" title="Sessões" subtitle="Agenda de exibições e venda de ingressos" />
      <div className="row g-4">
        <div className="col-lg-4 order-lg-2">
          <RequireLogin what="agendar e editar sessões">
            <SessionFormCard
              key={editing?.id ?? 'new'}
              editing={editing}
              onSaved={() => {
                setEditing(null);
                void reload();
              }}
              onCancel={() => setEditing(null)}
            />
          </RequireLogin>
        </div>
        <div className="col-lg-8 order-lg-1">
          {error && <ErrorAlert message={error} onRetry={reload} />}
          {loading && !sessions ? (
            <Loading />
          ) : sessions && sessions.length === 0 ? (
            <EmptyState icon="calendar-x">Nenhuma sessão agendada.</EmptyState>
          ) : (
            <div className="card shadow-sm">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Filme</th>
                      <th>Sala</th>
                      <th>Data / hora</th>
                      <th className="text-end">Inteira</th>
                      <th className="text-center">Ocupação</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {sessions?.map((s) => {
                      const sold = s.tickets.length;
                      const full = sold >= s.room.capacity;
                      const past = new Date(s.date).getTime() < now;
                      const rowClass = [past ? 'text-body-secondary' : '', editing?.id === s.id ? 'table-warning' : ''].join(' ');
                      return (
                        <tr key={s.id} className={rowClass}>
                          <td className="fw-semibold">
                            <i className="bi bi-film me-2 text-primary" />
                            {s.movie.title}
                          </td>
                          <td>Sala {s.room.number}</td>
                          <td className="text-nowrap">{formatDateTime(s.date)}</td>
                          <td className="text-end text-nowrap">{formatMoney(s.price)}</td>
                          <td className="text-center" style={{ minWidth: 110 }}>
                            <div className="progress" style={{ height: 6 }} title={`${sold}/${s.room.capacity}`}>
                              <div className={`progress-bar ${full ? 'bg-danger' : ''}`} style={{ width: `${(sold / s.room.capacity) * 100}%` }} />
                            </div>
                            <small>{sold}/{s.room.capacity}</small>
                          </td>
                          <td className="text-end">
                            <div className="d-flex gap-2 justify-content-end">
                              <button
                                className="btn btn-sm btn-success text-nowrap"
                                disabled={full || past}
                                onClick={() => setSellingId(s.id)}
                                title={past ? 'Sessão já ocorreu' : full ? 'Sessão lotada' : undefined}
                              >
                                <i className="bi bi-ticket-perforated me-1" />
                                {full ? 'Lotada' : 'Vender Ingresso'}
                              </button>
                              {isAuthenticated && (
                                <EditDeleteButtons what="sessão" onEdit={() => handleEdit(s)} onDelete={() => handleDelete(s)} />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
      {sellingId !== null && (
        <SellTicketModal sessionId={sellingId} onClose={() => setSellingId(null)} onSold={reload} />
      )}
    </>
  );
}
