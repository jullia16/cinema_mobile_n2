import { useState } from 'react';
import type { FormEvent } from 'react';
import { moviesApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { movieSchema, validate } from '../schemas';
import type { FieldErrors, MovieForm } from '../schemas';
import { GENRES, RATINGS } from '../types';
import type { Movie } from '../types';
import { formatDate, formatDuration, ratingClass, toDateInput } from '../format';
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

const FORM_ID = 'movie-form';

const emptyForm: MovieForm = {
  title: '',
  description: '',
  rating: 'L',
  duration: '',
  genre: '',
  startDate: '',
  endDate: '',
};

/** Converte um filme da API para os valores do formulário. */
const toForm = (m: Movie): MovieForm => ({
  title: m.title,
  description: m.description ?? '',
  rating: m.rating as MovieForm['rating'],
  duration: String(m.duration),
  genre: m.genre,
  startDate: toDateInput(m.startDate),
  endDate: toDateInput(m.endDate),
});

interface FormProps {
  editing: Movie | null;
  onSaved: () => void;
  onCancel: () => void;
}

function MovieFormCard({ editing, onSaved, onCancel }: FormProps) {
  const [form, setForm] = useState<MovieForm>(editing ? toForm(editing) : emptyForm);
  const [errors, setErrors] = useState<FieldErrors<MovieForm>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const set = (field: keyof MovieForm) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  // Mantém no select um gênero que não está na lista (ex.: cadastrado pelo Swagger)
  const genres: string[] = [...GENRES];
  if (form.genre && !genres.includes(form.genre)) genres.push(form.genre);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { data, errors } = validate(movieSchema, form);
    if (errors) return setErrors(errors);
    setBusy(true);
    try {
      if (editing) {
        await moviesApi.update(editing.id, data);
        toast(`Filme "${data.title}" atualizado!`);
      } else {
        await moviesApi.create(data);
        toast(`Filme "${data.title}" cadastrado!`);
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
      <FormCardHeader editing={!!editing} createLabel="Novo filme" editLabel={`Editar filme #${editing?.id}`} />
      <div className="card-body row g-3">
        <div className="col-12">
          <label className="form-label" htmlFor="title">Título</label>
          <input id="title" className={'form-control' + invalid(errors.title)} value={form.title} onChange={set('title')} />
          <FieldError message={errors.title} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="description">Sinopse</label>
          <textarea
            id="description"
            rows={3}
            className={'form-control' + invalid(errors.description)}
            value={form.description}
            onChange={set('description')}
          />
          <FieldError message={errors.description} />
          <div className="form-text">{form.description.trim().length}/10 caracteres mínimos</div>
        </div>
        <div className="col-sm-6">
          <label className="form-label" htmlFor="genre">Gênero</label>
          <select id="genre" className={'form-select' + invalid(errors.genre)} value={form.genre} onChange={set('genre')}>
            <option value="">Selecione...</option>
            {genres.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <FieldError message={errors.genre} />
        </div>
        <div className="col-6 col-sm-3">
          <label className="form-label" htmlFor="rating">Classificação</label>
          <select id="rating" className={'form-select' + invalid(errors.rating)} value={form.rating} onChange={set('rating')}>
            {RATINGS.map((r) => (
              <option key={r} value={r}>{r === 'L' ? 'Livre' : `${r} anos`}</option>
            ))}
          </select>
          <FieldError message={errors.rating} />
        </div>
        <div className="col-6 col-sm-3">
          <label className="form-label" htmlFor="duration">Duração (min)</label>
          <input
            id="duration"
            type="number"
            min={1}
            className={'form-control' + invalid(errors.duration)}
            value={String(form.duration)}
            onChange={set('duration')}
          />
          <FieldError message={errors.duration} />
        </div>
        <div className="col-sm-6">
          <label className="form-label" htmlFor="startDate">Em cartaz de</label>
          <input id="startDate" type="date" className={'form-control' + invalid(errors.startDate)} value={form.startDate} onChange={set('startDate')} />
          <FieldError message={errors.startDate} />
        </div>
        <div className="col-sm-6">
          <label className="form-label" htmlFor="endDate">até</label>
          <input id="endDate" type="date" className={'form-control' + invalid(errors.endDate)} value={form.endDate} onChange={set('endDate')} />
          <FieldError message={errors.endDate} />
        </div>
        <div className="col-12">
          <FormActions busy={busy} editing={!!editing} createLabel="Cadastrar filme" onCancel={onCancel} />
        </div>
      </div>
    </form>
  );
}

interface CardProps {
  movie: Movie;
  isEditing: boolean;
  onEdit?: (m: Movie) => void;
  onDelete?: (m: Movie) => void;
}

function MovieCard({ movie, isEditing, onEdit, onDelete }: CardProps) {
  return (
    <div className={'card h-100 shadow-sm movie-card' + (isEditing ? ' editing-item' : '')}>
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h2 className="h5 card-title mb-0">
            <i className="bi bi-film me-2 text-primary" />
            {movie.title}
          </h2>
          <span className={`badge ${ratingClass[movie.rating] ?? 'bg-secondary'}`} title="Classificação indicativa">
            {movie.rating}
          </span>
        </div>
        <div className="small text-body-secondary mb-2">
          <span className="me-3"><i className="bi bi-tag me-1" />{movie.genre}</span>
          <span><i className="bi bi-clock me-1" />{formatDuration(movie.duration)}</span>
        </div>
        <p className="card-text small flex-grow-1">{movie.description}</p>
        <div className="d-flex justify-content-between align-items-center small gap-2">
          <span className="text-body-secondary">
            <i className="bi bi-calendar-range me-1" />
            {formatDate(movie.startDate)} – {formatDate(movie.endDate)}
          </span>
          {onEdit && onDelete && (
            <EditDeleteButtons what="filme" onEdit={() => onEdit(movie)} onDelete={() => onDelete(movie)} />
          )}
        </div>
      </div>
    </div>
  );
}

export function MoviesPage() {
  const { data: movies, error, loading, reload } = useApi(moviesApi.list);
  const { isAuthenticated } = useAuth();
  const [editing, setEditing] = useState<Movie | null>(null);
  const toast = useToast();

  function handleEdit(movie: Movie) {
    setEditing(movie);
    scrollToForm(FORM_ID);
  }

  async function handleDelete(movie: Movie) {
    if (!confirm(`Excluir "${movie.title}"? As sessões deste filme (e os ingressos vendidos) também serão removidas.`)) return;
    try {
      await moviesApi.remove(movie.id);
      toast(`Filme "${movie.title}" excluído.`);
      if (editing?.id === movie.id) setEditing(null);
      void reload();
    } catch (err) {
      toast((err as Error).message, 'danger');
    }
  }

  return (
    <>
      <PageHeader icon="film" title="Filmes" subtitle="Catálogo de filmes em exibição" />
      <div className="row g-4">
        <div className="col-lg-4 order-lg-2">
          <RequireLogin what="cadastrar e editar filmes">
            {/* key: recria o formulário (e seu estado) ao trocar o item em edição */}
            <MovieFormCard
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
          {loading && !movies ? (
            <Loading />
          ) : movies && movies.length === 0 ? (
            <EmptyState icon="film">Nenhum filme cadastrado ainda.</EmptyState>
          ) : (
            <div className="row row-cols-1 row-cols-md-2 g-3">
              {movies?.map((m) => (
                <div className="col" key={m.id}>
                  <MovieCard
                    movie={m}
                    isEditing={editing?.id === m.id}
                    onEdit={isAuthenticated ? handleEdit : undefined}
                    onDelete={isAuthenticated ? handleDelete : undefined}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
