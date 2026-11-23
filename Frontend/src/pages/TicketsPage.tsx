import { useState } from 'react';
import { ticketsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import type { TicketWithSession } from '../types';
import { formatDateTime, formatMoney } from '../format';
import { useToast } from '../components/Toast';
import { SellTicketModal } from '../components/SellTicketModal';
import { EditDeleteButtons, EmptyState, ErrorAlert, Loading, PageHeader } from '../components/ui';

export function TicketsPage() {
  const { data: tickets, error, loading, reload } = useApi(ticketsApi.list);
  const { isAuthenticated } = useAuth();
  const [editing, setEditing] = useState<TicketWithSession | null>(null);
  const toast = useToast();
  const total = tickets?.reduce((sum, t) => sum + t.price, 0) ?? 0;

  async function handleDelete(ticket: TicketWithSession) {
    if (!confirm(`Cancelar o ingresso #${ticket.id} (assento ${ticket.seatNumber} · ${ticket.session.movie.title})? O assento ficará livre.`)) return;
    try {
      await ticketsApi.remove(ticket.id);
      toast(`Ingresso #${ticket.id} excluído.`);
      void reload();
    } catch (err) {
      toast((err as Error).message, 'danger');
    }
  }

  return (
    <>
      <PageHeader icon="ticket-perforated" title="Ingressos vendidos" subtitle="Para vender, use o botão “Vender Ingresso” em Sessões" />
      {error && <ErrorAlert message={error} onRetry={reload} />}
      {loading && !tickets ? (
        <Loading />
      ) : tickets && tickets.length === 0 ? (
        <EmptyState icon="ticket">Nenhum ingresso vendido ainda.</EmptyState>
      ) : (
        <>
          <div className="row g-3 mb-3">
            <div className="col-6 col-md-3">
              <div className="card shadow-sm"><div className="card-body">
                <div className="small text-body-secondary">Ingressos</div>
                <div className="fs-4 fw-bold">{tickets?.length}</div>
              </div></div>
            </div>
            <div className="col-6 col-md-3">
              <div className="card shadow-sm"><div className="card-body">
                <div className="small text-body-secondary">Arrecadado</div>
                <div className="fs-4 fw-bold text-success">{formatMoney(total)}</div>
              </div></div>
            </div>
          </div>
          <div className="card shadow-sm">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Filme</th>
                    <th>Sala</th>
                    <th>Sessão</th>
                    <th className="text-center">Assento</th>
                    <th>Tipo</th>
                    <th className="text-end">Valor</th>
                    {isAuthenticated && <th />}
                  </tr>
                </thead>
                <tbody>
                  {tickets?.map((t) => (
                    <tr key={t.id}>
                      <td className="text-body-secondary">{t.id}</td>
                      <td className="fw-semibold">{t.session.movie.title}</td>
                      <td>Sala {t.session.room.number}</td>
                      <td className="text-nowrap">{formatDateTime(t.session.date)}</td>
                      <td className="text-center">{t.seatNumber}</td>
                      <td>
                        <span className={`badge ${t.type === 'MEIA' ? 'text-bg-info' : 'text-bg-primary'}`}>
                          {t.type === 'MEIA' ? 'Meia' : 'Inteira'}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">{formatMoney(t.price)}</td>
                      {isAuthenticated && (
                        <td className="text-end">
                          <EditDeleteButtons what={`ingresso #${t.id}`} onEdit={() => setEditing(t)} onDelete={() => handleDelete(t)} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      {editing && (
        <SellTicketModal
          sessionId={editing.sessionId}
          ticket={editing}
          onClose={() => setEditing(null)}
          onSold={reload}
        />
      )}
    </>
  );
}
