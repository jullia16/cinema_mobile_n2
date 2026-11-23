import { useState } from 'react';
import type { FormEvent } from 'react';
import { roomsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { roomSchema, validate } from '../schemas';
import type { FieldErrors, RoomForm } from '../schemas';
import type { Room } from '../types';
import { useToast } from '../components/Toast';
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

const FORM_ID = 'room-form';

const emptyForm: RoomForm = { number: '', capacity: '', name: '' };

const toForm = (r: Room): RoomForm => ({
  number: String(r.number),
  capacity: String(r.capacity),
  name: r.name ?? '',
});

interface FormProps {
  editing: Room | null;
  onSaved: () => void;
  onCancel: () => void;
}

function RoomFormCard({ editing, onSaved, onCancel }: FormProps) {
  const [form, setForm] = useState<RoomForm>(editing ? toForm(editing) : emptyForm);
  const [errors, setErrors] = useState<FieldErrors<RoomForm>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const set = (field: keyof RoomForm) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { data, errors } = validate(roomSchema, form);
    if (errors) return setErrors(errors);
    setBusy(true);
    try {
      if (editing) {
        // na edição enviamos o nome mesmo vazio, para permitir apagar a descrição
        await roomsApi.update(editing.id, { ...data, name: data.name ?? '' });
        toast(`Sala ${data.number} atualizada!`);
      } else {
        await roomsApi.create({ ...data, name: data.name || undefined });
        toast(`Sala ${data.number} cadastrada!`);
        setForm(emptyForm);
      }
      onSaved();
    } catch (err) {
      toast((err as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id={FORM_ID} className="card shadow-sm" onSubmit={submit} noValidate>
      <FormCardHeader editing={!!editing} createLabel="Nova sala" editLabel={`Editar sala ${editing?.number}`} />
      <div className="card-body row g-3">
        <div className="col-6">
          <label className="form-label" htmlFor="number">Número</label>
          <input id="number" type="number" min={1} className={'form-control' + invalid(errors.number)} value={String(form.number)} onChange={set('number')} />
          <FieldError message={errors.number} />
        </div>
        <div className="col-6">
          <label className="form-label" htmlFor="capacity">Capacidade</label>
          <input id="capacity" type="number" min={1} className={'form-control' + invalid(errors.capacity)} value={String(form.capacity)} onChange={set('capacity')} />
          <FieldError message={errors.capacity} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="name">
            Descrição <span className="text-body-secondary">(opcional)</span>
          </label>
          <input id="name" placeholder="Ex.: IMAX, 3D, VIP" className="form-control" value={form.name ?? ''} onChange={set('name')} />
        </div>
        <div className="col-12">
          <FormActions busy={busy} editing={!!editing} createLabel="Cadastrar sala" onCancel={onCancel} />
        </div>
      </div>
    </form>
  );
}

export function RoomsPage() {
  const { data: rooms, error, loading, reload } = useApi(roomsApi.list);
  const { isAuthenticated } = useAuth();
  const [editing, setEditing] = useState<Room | null>(null);
  const toast = useToast();

  function handleEdit(room: Room) {
    setEditing(room);
    scrollToForm(FORM_ID);
  }

  async function handleDelete(room: Room) {
    if (!confirm(`Excluir a sala ${room.number}? Todas as sessões desta sala (e os ingressos vendidos) também serão removidas.`)) return;
    try {
      await roomsApi.remove(room.id);
      toast(`Sala ${room.number} excluída.`);
      if (editing?.id === room.id) setEditing(null);
      void reload();
    } catch (err) {
      toast((err as Error).message, 'danger');
    }
  }

  return (
    <>
      <PageHeader icon="door-open" title="Salas" subtitle="Salas de exibição e capacidade de público" />
      <div className="row g-4">
        <div className="col-lg-4 order-lg-2">
          <RequireLogin what="cadastrar e editar salas">
            <RoomFormCard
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
          {loading && !rooms ? (
            <Loading />
          ) : rooms && rooms.length === 0 ? (
            <EmptyState icon="door-open">Nenhuma sala cadastrada ainda.</EmptyState>
          ) : (
            <div className="row row-cols-2 row-cols-sm-3 row-cols-xl-4 g-3">
              {rooms?.map((r) => (
                <div className="col" key={r.id}>
                  <div className={'card text-center h-100 shadow-sm' + (editing?.id === r.id ? ' editing-item' : '')}>
                    <div className="card-body">
                      <div className="display-6 fw-bold text-primary">{r.number}</div>
                      <div className="text-body-secondary small mb-2">Sala {r.name && `· ${r.name}`}</div>
                      <span className="badge text-bg-light border">
                        <i className="bi bi-people me-1" />
                        {r.capacity} lugares
                      </span>
                    </div>
                    {isAuthenticated && (
                      <div className="card-footer bg-transparent border-0 pt-0 pb-3">
                        <EditDeleteButtons what={`sala ${r.number}`} onEdit={() => handleEdit(r)} onDelete={() => handleDelete(r)} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
