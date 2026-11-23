import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { sessionsApi, ticketsApi } from '../api/services';
import { ticketSchema, validate } from '../schemas';
import type { FieldErrors, TicketForm } from '../schemas';
import type { Session, Ticket, TicketType } from '../types';
import { formatDateTime, formatMoney } from '../format';
import { useToast } from './Toast';
import { FieldError } from './ui';

interface Props {
  sessionId: number;
  /** Se informado, o modal edita este ingresso (assento/tipo) em vez de vender um novo. */
  ticket?: Ticket;
  onClose: () => void;
  onSold: () => void;
}

export function SellTicketModal({ sessionId, ticket, onClose, onSold }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<TicketForm>(
    ticket ? { type: ticket.type, seatNumber: ticket.seatNumber } : { type: 'INTEIRA', seatNumber: '' },
  );
  const [errors, setErrors] = useState<FieldErrors<TicketForm>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  // Busca a sessão atualizada para refletir assentos vendidos agora há pouco
  useEffect(() => {
    sessionsApi.get(sessionId).then(setSession, (e: Error) => setLoadError(e.message));
  }, [sessionId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // o assento do próprio ingresso em edição não conta como ocupado
  const taken = new Set(session?.tickets.filter((t) => t.id !== ticket?.id).map((t) => t.seatNumber));
  // ao editar sem trocar o tipo, o valor pago é mantido (igual ao backend)
  const priceFor = (type: TicketType) =>
    ticket && type === ticket.type ? ticket.price : session ? (type === 'MEIA' ? session.price / 2 : session.price) : 0;
  const unitPrice = priceFor(form.type as TicketType);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { data, errors } = validate(ticketSchema, form);
    if (errors) return setErrors(errors);
    setBusy(true);
    try {
      if (ticket) {
        const updated = await ticketsApi.update(ticket.id, data);
        toast(`Ingresso #${updated.id} atualizado: assento ${updated.seatNumber} · ${formatMoney(updated.price)}`);
      } else {
        const sold = await ticketsApi.create({ sessionId, ...data });
        toast(`Ingresso vendido: assento ${sold.seatNumber} · ${formatMoney(sold.price)}`);
      }
      onSold();
      onClose();
    } catch (err) {
      toast((err as Error).message, 'danger');
      // Recarrega para mostrar o assento caso alguém tenha comprado antes
      sessionsApi.get(sessionId).then(setSession, () => {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="modal d-block" tabIndex={-1} role="dialog" aria-modal="true" onClick={onClose}>
        <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
          <form className="modal-content" onSubmit={submit} noValidate>
            <div className="modal-header">
              <h2 className="modal-title h5">
                <i className={`bi bi-${ticket ? 'pencil-square' : 'ticket-perforated'} me-2 text-primary`} />
                {ticket ? `Editar ingresso #${ticket.id}` : 'Vender ingresso'}
              </h2>
              <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose} />
            </div>
            <div className="modal-body">
              {loadError && <div className="alert alert-danger">{loadError}</div>}
              {!session && !loadError && <div className="text-center py-4"><span className="spinner-border" /></div>}
              {session && (
                <>
                  <div className="p-3 rounded-3 bg-body-tertiary mb-3">
                    <div className="fw-semibold">{session.movie.title}</div>
                    <div className="small text-body-secondary">
                      <i className="bi bi-door-open me-1" />Sala {session.room.number}
                      <i className="bi bi-calendar-event ms-3 me-1" />{formatDateTime(session.date)}
                    </div>
                  </div>

                  <label className="form-label fw-semibold">Tipo de ingresso</label>
                  <div className="row g-2 mb-1">
                    {(['INTEIRA', 'MEIA'] as TicketType[]).map((t) => (
                      <div className="col-6" key={t}>
                        <input
                          type="radio"
                          className="btn-check"
                          name="type"
                          id={`type-${t}`}
                          checked={form.type === t}
                          onChange={() => setForm((f) => ({ ...f, type: t }))}
                        />
                        <label className="btn btn-outline-primary w-100" htmlFor={`type-${t}`}>
                          <div className="fw-semibold">{t === 'INTEIRA' ? 'Inteira' : 'Meia-entrada'}</div>
                          <div className="small">{formatMoney(priceFor(t))}</div>
                        </label>
                      </div>
                    ))}
                  </div>
                  <FieldError message={errors.type} />

                  <label className="form-label fw-semibold mt-3">
                    Assento{' '}
                    <span className="fw-normal small text-body-secondary">
                      ({session.room.capacity - taken.size} de {session.room.capacity} livres)
                    </span>
                  </label>
                  <div className="screen-bar mb-2">TELA</div>
                  <div className={'seat-grid' + (errors.seatNumber ? ' border border-danger rounded p-1' : '')}>
                    {Array.from({ length: session.room.capacity }, (_, i) => i + 1).map((n) => {
                      const isTaken = taken.has(n);
                      const selected = Number(form.seatNumber) === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          disabled={isTaken}
                          title={isTaken ? `Assento ${n} ocupado` : `Assento ${n}`}
                          className={`seat btn btn-sm ${isTaken ? 'btn-secondary' : selected ? 'btn-success' : 'btn-outline-secondary'}`}
                          onClick={() => {
                            setForm((f) => ({ ...f, seatNumber: n }));
                            setErrors((er) => ({ ...er, seatNumber: undefined }));
                          }}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError message={errors.seatNumber} />
                  <div className="small text-body-secondary mt-2">
                    <span className="legend bg-success" /> selecionado
                    <span className="legend bg-secondary ms-3" /> ocupado
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer justify-content-between">
              <div>
                <span className="text-body-secondary me-2">Valor final:</span>
                <span className="fs-4 fw-bold text-success">{formatMoney(unitPrice)}</span>
              </div>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button>
                <button type="submit" className="btn btn-success" disabled={!session || busy}>
                  {busy ? <span className="spinner-border spinner-border-sm me-2" /> : <i className={`bi bi-${ticket ? 'floppy' : 'cart-check'} me-2`} />}
                  {ticket ? 'Salvar alterações' : 'Confirmar venda'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}
