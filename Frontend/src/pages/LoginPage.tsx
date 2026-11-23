import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { authApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { loginSchema, registerSchema, validate } from '../schemas';
import { useToast } from '../components/Toast';
import { FieldError, invalid, SubmitButton } from '../components/ui';

type Mode = 'login' | 'register';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) return <Navigate to="/sessoes" replace />;

  const set = (field: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setApiError(null);
    const result = mode === 'login' ? validate(loginSchema, form) : validate(registerSchema, form);
    if (result.errors) return setErrors(result.errors);
    setBusy(true);
    try {
      if (mode === 'register') {
        await authApi.register(form.name.trim(), form.email, form.password);
        toast('Conta criada!');
      }
      await login(form.email, form.password);
      navigate('/sessoes');
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-sm-10 col-md-7 col-lg-5">
        <div className="card shadow">
          <div className="card-body p-4">
            <div className="text-center mb-4">
              <i className="bi bi-camera-reels-fill fs-1 text-warning" />
              <h1 className="h4 mt-2">{mode === 'login' ? 'Entrar no CineWeb' : 'Criar conta'}</h1>
              <p className="text-body-secondary small mb-0">Área administrativa do cinema</p>
            </div>
            <ul className="nav nav-pills nav-fill mb-4">
              {(['login', 'register'] as Mode[]).map((m) => (
                <li className="nav-item" key={m}>
                  <button
                    type="button"
                    className={`nav-link${mode === m ? ' active' : ''}`}
                    onClick={() => { setMode(m); setErrors({}); setApiError(null); }}
                  >
                    {m === 'login' ? 'Entrar' : 'Cadastrar'}
                  </button>
                </li>
              ))}
            </ul>
            {apiError && (
              <div className="alert alert-danger py-2 small">
                <i className="bi bi-exclamation-triangle me-2" />
                {apiError}
              </div>
            )}
            <form onSubmit={submit} noValidate className="d-grid gap-3">
              {mode === 'register' && (
                <div>
                  <label className="form-label" htmlFor="name">Nome</label>
                  <input id="name" className={'form-control' + invalid(errors.name)} value={form.name} onChange={set('name')} />
                  <FieldError message={errors.name} />
                </div>
              )}
              <div>
                <label className="form-label" htmlFor="email">E-mail</label>
                <input id="email" type="email" autoComplete="email" className={'form-control' + invalid(errors.email)} value={form.email} onChange={set('email')} />
                <FieldError message={errors.email} />
              </div>
              <div>
                <label className="form-label" htmlFor="password">Senha</label>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className={'form-control' + invalid(errors.password)}
                  value={form.password}
                  onChange={set('password')}
                />
                <FieldError message={errors.password} />
              </div>
              <SubmitButton busy={busy} icon={mode === 'login' ? 'box-arrow-in-right' : 'person-plus'}>
                {mode === 'login' ? 'Entrar' : 'Criar conta e entrar'}
              </SubmitButton>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
