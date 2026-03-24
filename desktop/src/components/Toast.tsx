import { useToastStore } from '../store/toast.ts';

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-[14px] shadow-lg animate-[slideUp_0.2s_ease-out] ${
            toast.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : toast.type === 'error'
                ? 'bg-red-500/10 border-red-500/20 text-red-400'
                : 'bg-(--color-surface) border-(--color-border) text-(--color-text-primary)'
          }`}
        >
          <span className="flex-1">{toast.message}</span>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-(--color-text-tertiary) hover:text-(--color-text-primary) text-xs"
          >
            {'\u2715'}
          </button>
        </div>
      ))}
    </div>
  );
}
