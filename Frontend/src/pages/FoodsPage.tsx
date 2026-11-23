import { useState } from 'react';
import type { FormEvent } from 'react';
import { foodsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { foodSchema, validate } from '../schemas';
import type { FieldErrors, FoodForm } from '../schemas';
import { FOOD_CATEGORIES } from '../types';
import type { Food } from '../types';
import { formatMoney } from '../format';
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

const FORM_ID = 'food-form';

const categoryIcon: Record<string, string> = {
  Pipoca: 'basket2',
  Bebida: 'cup-straw',
  Doce: 'cake2',
  Salgado: 'egg-fried',
  Combo: 'bag-heart',
};

const emptyForm: FoodForm = { name: '', category: 'Pipoca', price: '', description: '', available: true };

const toForm = (f: Food): FoodForm => ({
  name: f.name,
  category: f.category as FoodForm['category'],
  price: String(f.price),
  description: f.description ?? '',
  available: f.available,
});

interface FormProps {
  editing: Food | null;
  onSaved: () => void;
  onCancel: () => void;
}

function FoodFormCard({ editing, onSaved, onCancel }: FormProps) {
  const [form, setForm] = useState<FoodForm>(editing ? toForm(editing) : emptyForm);
  const [errors, setErrors] = useState<FieldErrors<FoodForm>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const set = (field: keyof FoodForm) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { data, errors } = validate(foodSchema, form);
    if (errors) return setErrors(errors);
    setBusy(true);
    try {
      const payload = { ...data, description: data.description ?? '' };
      if (editing) {
        await foodsApi.update(editing.id, payload);
        toast(`"${data.name}" atualizado!`);
      } else {
        await foodsApi.create(payload);
        toast(`"${data.name}" adicionado aos lanches!`);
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
      <FormCardHeader editing={!!editing} createLabel="Novo alimento" editLabel={`Editar "${editing?.name}"`} />
      <div className="card-body row g-3">
        <div className="col-12">
          <label className="form-label" htmlFor="food-name">Nome</label>
          <input id="food-name" placeholder="Ex.: Pipoca grande" className={'form-control' + invalid(errors.name)} value={form.name} onChange={set('name')} />
          <FieldError message={errors.name} />
        </div>
        <div className="col-sm-6 col-lg-12 col-xl-6">
          <label className="form-label" htmlFor="food-category">Categoria</label>
          <select id="food-category" className={'form-select' + invalid(errors.category)} value={form.category} onChange={set('category')}>
            {FOOD_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <FieldError message={errors.category} />
        </div>
        <div className="col-sm-6 col-lg-12 col-xl-6">
          <label className="form-label" htmlFor="food-price">Preço</label>
          <div className="input-group has-validation">
            <span className="input-group-text">R$</span>
            <input id="food-price" type="number" min={0} step="0.1" className={'form-control' + invalid(errors.price)} value={String(form.price)} onChange={set('price')} />
          </div>
          <FieldError message={errors.price} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="food-description">
            Descrição <span className="text-body-secondary">(opcional)</span>
          </label>
          <textarea
            id="food-description"
            rows={2}
            placeholder="Ex.: 500 g, com manteiga"
            className="form-control"
            value={form.description ?? ''}
            onChange={set('description')}
          />
        </div>
        <div className="col-12">
          <div className="form-check form-switch">
            <input
              id="food-available"
              className="form-check-input"
              type="checkbox"
              role="switch"
              checked={form.available}
              onChange={(e) => setForm((f) => ({ ...f, available: e.target.checked }))}
            />
            <label className="form-check-label" htmlFor="food-available">Disponível para venda</label>
          </div>
        </div>
        <div className="col-12">
          <FormActions busy={busy} editing={!!editing} createLabel="Cadastrar alimento" onCancel={onCancel} />
        </div>
      </div>
    </form>
  );
}

export function FoodsPage() {
  const { data: foods, error, loading, reload } = useApi(foodsApi.list);
  const { isAuthenticated } = useAuth();
  const [editing, setEditing] = useState<Food | null>(null);
  const toast = useToast();

  function handleEdit(food: Food) {
    setEditing(food);
    scrollToForm(FORM_ID);
  }

  async function handleDelete(food: Food) {
    if (!confirm(`Excluir "${food.name}" dos lanches?`)) return;
    try {
      await foodsApi.remove(food.id);
      toast(`"${food.name}" excluído.`);
      if (editing?.id === food.id) setEditing(null);
      void reload();
    } catch (err) {
      toast((err as Error).message, 'danger');
    }
  }

  // Agrupa por categoria, na ordem definida em FOOD_CATEGORIES
  const groups = FOOD_CATEGORIES.map((c) => ({ category: c, items: foods?.filter((f) => f.category === c) ?? [] })).filter(
    (g) => g.items.length > 0,
  );

  return (
    <>
      <PageHeader icon="cup-straw" title="Lanches" subtitle="Pipocas, bebidas, doces e salgados à venda no cinema" />
      <div className="row g-4">
        <div className="col-lg-4 order-lg-2">
          <RequireLogin what="cadastrar e editar alimentos">
            <FoodFormCard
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
          {loading && !foods ? (
            <Loading />
          ) : foods && foods.length === 0 ? (
            <EmptyState icon="cup-straw">Nenhum alimento cadastrado ainda.</EmptyState>
          ) : (
            groups.map((g) => (
              <section key={g.category} className="mb-4">
                <h2 className="h6 text-uppercase text-body-secondary mb-2">
                  <i className={`bi bi-${categoryIcon[g.category] ?? 'basket'} me-2`} />
                  {g.category}
                </h2>
                <div className="row row-cols-1 row-cols-md-2 g-3">
                  {g.items.map((f) => (
                    <div className="col" key={f.id}>
                      <div
                        className={
                          'card h-100 shadow-sm' +
                          (editing?.id === f.id ? ' editing-item' : '') +
                          (f.available ? '' : ' opacity-75')
                        }
                      >
                        <div className="card-body d-flex flex-column">
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <h3 className="h6 mb-1">{f.name}</h3>
                            <span className="fw-bold text-success text-nowrap">{formatMoney(f.price)}</span>
                          </div>
                          {f.description && <p className="small text-body-secondary mb-2">{f.description}</p>}
                          <div className="d-flex justify-content-between align-items-center mt-auto pt-2">
                            {f.available ? (
                              <span className="badge text-bg-success-subtle border border-success-subtle text-success-emphasis">Disponível</span>
                            ) : (
                              <span className="badge text-bg-secondary">Esgotado</span>
                            )}
                            {isAuthenticated && (
                              <EditDeleteButtons what={f.name} onEdit={() => handleEdit(f)} onDelete={() => handleDelete(f)} />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </>
  );
}
