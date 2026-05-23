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
    <form onSubmit={submit} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{editingTeam ? 'Edit team' : 'Create team'}</h2>
        {editingTeam && (
          <button type="button" onClick={onCancelEdit} className="rounded-md p-2 text-stone-500 hover:bg-stone-100" title="Cancel edit">
            <X size={18} />
          </button>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-stone-700">
          Team name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
            placeholder="Sunday Sweat"
          />
        </label>
        <label className="text-sm font-medium text-stone-700">
          Manager
          <input
            value={manager}
            onChange={(event) => setManager(event.target.value)}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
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
