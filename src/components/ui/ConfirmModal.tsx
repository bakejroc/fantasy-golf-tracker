import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDanger?: boolean;
}

export function ConfirmModal({ title, message, confirmLabel, onConfirm, onCancel, isDanger = false }: ConfirmModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog aria-label={title} ref={ref} onCancel={onCancel} className="m-auto w-full max-w-lg rounded-3xl bg-transparent text-inherit backdrop:bg-slate-950/70">
      <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white p-5 shadow-2xl dark:bg-slate-950">
        <div className="flex items-start gap-3">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${isDanger ? 'bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-200' : 'bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-100'}`}>
            <AlertTriangle size={20} />
          </span>
          <div>
            <h2 className="text-xl font-black">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{message}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-black hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              isDanger
                ? 'rounded-full bg-rose-600 px-4 py-2 text-sm font-black text-white hover:bg-rose-700'
                : 'rounded-full bg-slate-950 px-4 py-2 text-sm font-black text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950'
            }
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </dialog>
  );
}
