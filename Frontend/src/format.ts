const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatMoney = (v: number) => currency.format(v);

/** Data e hora local da sessão. */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Datas de exibição são salvas como meia-noite UTC — formatar em UTC evita "voltar um dia". */
export const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

/** ISO (meia-noite UTC) -> valor de <input type="date">. */
export const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : '');

/** ISO -> valor de <input type="datetime-local"> no fuso local. */
export const toDateTimeLocalInput = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export const formatDuration = (min: number) =>
  min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}` : `${min} min`;

export const ratingClass: Record<string, string> = {
  L: 'bg-success',
  '10': 'bg-info text-dark',
  '12': 'bg-warning text-dark',
  '14': 'bg-orange',
  '16': 'bg-danger',
  '18': 'bg-dark',
};
