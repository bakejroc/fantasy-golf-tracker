import { Plus, Save, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import type { FantasyTeam } from '../data/types';

interface TeamFormProps {
  editingTeam?: FantasyTeam;
  onCreateTeam: (name: string, manager: string) => void;
  onUpdateTeam: (teamId: string, name: string, manager: string) => void;
  onCancelEdit: () => void;
}

export function TeamForm({ editingTeam, onCreateTeam, onUpdateTeam, onCancelEdit }: TeamFormProps) {
  const [name, setName] = useState('');
  const [manager, setManager] = useState('');

  useEffect(() => {
    setName(editingTeam?.name ?? '');
    setManager(editingTeam?.manager ?? '');
  }, [editingTeam]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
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
    <form onSubmit={submit} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{editingTeam ? 'Edit team' : 'Create team'}</h2>
        {editingTeam && (
          <button type="button" onClick={onCancelEdit} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Cancel edit">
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
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-white/10 dark:bg-slate-950"
            placeholder="Sunday Sweat"
          />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Manager
          <input
            value={manager}
            onChange={(event) => setManager(event.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-white/10 dark:bg-slate-950"
            placeholder="Jake"
          />
        </label>
      </div>
      <button className="mt-4 inline-flex items-center gap-2 rounded-md bg-fairway-700 px-4 py-2 font-semibold text-white hover:bg-fairway-900">
        {editingTeam ? <Save size={18} /> : <Plus size={18} />}
        {editingTeam ? 'Save team' : 'Add team'}
      </button>
    </form>
  );
}
