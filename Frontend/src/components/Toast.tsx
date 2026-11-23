import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';

type Variant = 'success' | 'danger';
interface ToastItem {
  id: number;
  message: string;
  variant: Variant;
}

const ToastContext = createContext<(message: string, variant?: Variant) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const show = useCallback((message: string, variant: Variant = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, variant }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-container position-fixed bottom-0 end-0 p-3">
        {toasts.map((t) => (
          <div key={t.id} className={`toast show align-items-center text-bg-${t.variant} border-0`} role="status">
            <div className="d-flex">
              <div className="toast-body">
                <i className={`bi bi-${t.variant === 'success' ? 'check-circle' : 'x-circle'} me-2`} />
                {t.message}
              </div>
              <button
                type="button"
                className="btn-close btn-close-white me-2 m-auto"
                aria-label="Fechar"
                onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
              />
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
