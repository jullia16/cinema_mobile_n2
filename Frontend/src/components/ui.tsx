import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function PageHeader({ icon, title, subtitle }: { icon: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h1 className="h3 mb-1">
        <i className={`bi bi-${icon} me-2 text-primary`} />
        {title}
      </h1>
      {subtitle && <p className="text-body-secondary mb-0">{subtitle}</p>}
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  return message ? <div className="invalid-feedback d-block">{message}</div> : null;
}

/** Classe do Bootstrap para borda vermelha em campos inválidos. */
export const invalid = (message?: string) => (message ? ' is-invalid' : '');

export function Loading() {
  return (
    <div className="text-center py-5 text-body-secondary">
      <div className="spinner-border spinner-border-sm me-2" role="status" />
      Carregando...
    </div>
  );
}

export function ErrorAlert({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="alert alert-danger d-flex align-items-center gap-2" role="alert">
      <i className="bi bi-exclamation-triangle-fill" />
      <span className="flex-grow-1">{message}</span>
      {onRetry && (
        <button className="btn btn-sm btn-outline-danger" onClick={onRetry}>
          <i className="bi bi-arrow-clockwise me-1" />
          Tentar novamente
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="text-center text-body-secondary py-5 border rounded-3 bg-body-tertiary">
      <i className={`bi bi-${icon} fs-1 d-block mb-2`} />
      {children}
    </div>
  );
}

/** Mostra o formulário só para usuários logados (rotas de criação exigem JWT no backend). */
export function RequireLogin({ children, what }: { children: ReactNode; what: string }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <>{children}</>;
  return (
    <div className="card shadow-sm">
      <div className="card-body text-center py-4">
        <i className="bi bi-lock fs-2 text-body-secondary d-block mb-2" />
        <p className="mb-3">Faça login para {what}.</p>
        <Link to="/login" className="btn btn-primary">
          <i className="bi bi-box-arrow-in-right me-1" />
          Entrar
        </Link>
      </div>
    </div>
  );
}

/** Rola a tela até o formulário (útil no celular, onde a lista fica abaixo). */
export const scrollToForm = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** Cabeçalho do card de formulário: muda entre "Novo X" e "Editar X". */
export function FormCardHeader({ editing, createLabel, editLabel }: { editing: boolean; createLabel: string; editLabel: string }) {
  return (
    <div className={'card-header fw-semibold' + (editing ? ' text-bg-warning' : '')}>
      <i className={`bi bi-${editing ? 'pencil-square' : 'plus-circle'} me-2`} />
      {editing ? editLabel : createLabel}
    </div>
  );
}

/** Botão de salvar + (na edição) botão de cancelar. */
export function FormActions({
  busy,
  editing,
  createLabel,
  onCancel,
}: {
  busy: boolean;
  editing: boolean;
  createLabel: string;
  onCancel: () => void;
}) {
  return (
    <div className="d-flex gap-2">
      {editing && (
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={busy}>
          Cancelar
        </button>
      )}
      <div className="flex-grow-1">
        <SubmitButton busy={busy} icon={editing ? 'floppy' : 'check-lg'}>
          {editing ? 'Salvar alterações' : createLabel}
        </SubmitButton>
      </div>
    </div>
  );
}

/** Par de botões Editar / Excluir usado em cards e tabelas. */
export function EditDeleteButtons({ onEdit, onDelete, what }: { onEdit: () => void; onDelete: () => void; what: string }) {
  return (
    <div className="btn-group btn-group-sm" role="group" aria-label={`Ações de ${what}`}>
      <button type="button" className="btn btn-outline-primary" onClick={onEdit} title={`Editar ${what}`}>
        <i className="bi bi-pencil" />
      </button>
      <button type="button" className="btn btn-outline-danger" onClick={onDelete} title={`Excluir ${what}`}>
        <i className="bi bi-trash" />
      </button>
    </div>
  );
}

export function SubmitButton({ busy, icon, children }: { busy: boolean; icon: string; children: ReactNode }) {
  return (
    <button type="submit" className="btn btn-primary w-100" disabled={busy}>
      {busy ? (
        <span className="spinner-border spinner-border-sm me-2" />
      ) : (
        <i className={`bi bi-${icon} me-2`} />
      )}
      {children}
    </button>
  );
}
