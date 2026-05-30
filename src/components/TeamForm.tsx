import { Plus, Save, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import type { FantasyTeam } from '../data/types';

interface TeamFormProps {
  editingTeam?: FantasyTeam;
  canEdit?: boolean;
  disabledReason?: string;
  onCreateTeam: (name: string, manager: string) => void;
  onUpdateTeam: (teamId: string, name: string, manager: string) => void;
  onCancelEdit: () => void;
}

export function TeamForm({ editingTeam, canEdit = true, disabledReason, onCreateTeam, onUpdateTeam, onCancelEdit }: TeamFormProps) {
  const [name, setName] = useState('');
  const [manager, setManager] = useState('');

  useEffect(() => {
    setName(editingTeam?.name ?? '');
    setManager(editingTeam?.manager ?? '');
  }, [editingTeam]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!canEdit) return;
    if (!name.trim() || !manager.trim()) return;

    if (editingTeam) {
      onUpdateTeam(editingTeam.id, name, manager);
    } else {
      onCreateTeam(name, manager);
    }

    setName('');
    setManager('');
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/78">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black">{editingTeam ? 'Edit team' : 'Create team'}</h2>
        {editingTeam && (
          <button type="button" onClick={onCancelEdit} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]" title="Cancel edit">
            <X size={18} />
          </button>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Team name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={!canEdit}
            className="mt-1 w-full rounded-2xl border border-slate-200 bg-white/80 px-3 py-2.5 font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
            placeholder="Sunday Sweat"
          />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Manager
          <input
            value={manager}
            onChange={(event) => setManager(event.target.value)}
            disabled={!canEdit}
            className="mt-1 w-full rounded-2xl border border-slate-200 bg-white/80 px-3 py-2.5 font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
            placeholder="Jake"
          />
        </label>
      </div>
      {!canEdit && disabledReason && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">{disabledReason}</p>}
      <button disabled={!canEdit} className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-blue-600 px-4 py-2 font-black text-white shadow-glow disabled:cursor-not-allowed disabled:from-stone-300 disabled:to-stone-300">
        {editingTeam ? <Save size={18} /> : <Plus size={18} />}
        {editingTeam ? 'Save team' : 'Add team'}
      </button>
    </form>
  );
}
