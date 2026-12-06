import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

export interface NotifyOptions {
  type?: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  eventKey?: string;
}

interface NotificationContextValue {
  notify: (opts: NotifyOptions) => void;
}

const NotificationContext = createContext<NotificationContextValue>({
  notify: () => {},
});

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<NotifyOptions | null>(null);

  const notify = useCallback((opts: NotifyOptions) => {
    setToast(opts);
    setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <NotificationContext.Provider value={{ notify }}>
      {children}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-slate-900 border border-slate-700 text-white px-4 py-3 shadow-xl text-xs">
          <p className="font-bold">{toast.title}</p>
          {toast.message && <p className="text-slate-300 mt-0.5">{toast.message}</p>}
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotify() {
  return useContext(NotificationContext);
}
