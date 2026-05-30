import { Lock, RotateCcw, ShieldCheck, Unlock } from 'lucide-react';
import { FormEvent, useState } from 'react';
import type { SlateAuditLog, SlateSnapshot, StorageStatus } from '../../storage/types';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { ConfirmModal } from '../ui/ConfirmModal';

interface AdminSafetyPanelProps {
  storageStatus: StorageStatus;
  isAdminUnlocked: boolean;
  hasAdminPasscode: boolean;
  auditLogs: SlateAuditLog[];
  snapshots: SlateSnapshot[];
  onUnlock: (passcode: string) => boolean;
  onLock: () => void;
  onRestoreSnapshot: (snapshotId: string) => void;
}

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));

const formatAction = (value: SlateAuditLog['action']) => value.replace(/_/g, ' ');

export function AdminSafetyPanel({
  storageStatus,
  isAdminUnlocked,
  hasAdminPasscode,
  auditLogs,
  snapshots,
  onUnlock,
  onLock,
  onRestoreSnapshot,
}: AdminSafetyPanelProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string>();
  const [snapshotToRestore, setSnapshotToRestore] = useState<SlateSnapshot>();
  const needsAdmin = storageStatus.isShared;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError(undefined);
    if (onUnlock(passcode)) {
      setPasscode('');
      return;
    }
    setError('Admin passcode did not match.');
  };

  return (
    <Card className="p-5">
      {snapshotToRestore && (
        <ConfirmModal
          title="Restore snapshot?"
          message={`Restore the selected slate to the snapshot from ${formatDateTime(snapshotToRestore.createdAt)}? This will replace current teams, exposures, and outright positions for this slate.`}
          confirmLabel="Restore snapshot"
          isDanger
          onConfirm={() => {
            onRestoreSnapshot(snapshotToRestore.id);
            setSnapshotToRestore(undefined);
          }}
          onCancel={() => setSnapshotToRestore(undefined)}
        />
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            {isAdminUnlocked || !needsAdmin ? <ShieldCheck size={18} className="text-emerald-500" /> : <Lock size={18} className="text-amber-500" />}
            <h2 className="text-xl font-black">Admin safety</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {needsAdmin
              ? 'Shared slate edits are locked by default to prevent accidental overwrite.'
              : 'Local browser storage remains editable without admin unlock.'}
          </p>
        </div>
        <Chip tone={!needsAdmin || isAdminUnlocked ? 'good' : 'warn'}>{!needsAdmin || isAdminUnlocked ? 'Writes enabled' : 'Read-only shared slate'}</Chip>
      </div>

      {needsAdmin && (
        <div className="mt-4">
          {isAdminUnlocked ? (
            <button
              type="button"
              onClick={onLock}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-sm font-black hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
            >
              <Lock size={16} />
              Lock admin mode
            </button>
          ) : hasAdminPasscode ? (
            <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <input
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                type="password"
                placeholder="Admin passcode"
                className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2.5 font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
              />
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-blue-600 px-4 py-2 text-sm font-black text-white shadow-glow">
                <Unlock size={16} />
                Unlock
              </button>
            </form>
          ) : (
            <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              Add <code>VITE_ADMIN_PASSCODE</code> locally and in Netlify to enable shared-slate editing.
            </p>
          )}
          {error && <p className="mt-2 text-sm font-semibold text-rose-600 dark:text-rose-300">{error}</p>}
        </div>
      )}

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Recent audit</h3>
          <div className="mt-3 grid gap-2">
            {auditLogs.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">No shared audit entries yet.</p>
            ) : (
              auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="rounded-2xl border border-slate-200 bg-white/60 p-3 text-sm dark:border-white/10 dark:bg-white/[0.04]">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-black capitalize">{formatAction(log.action)}</p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(log.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{log.message}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {log.teamCount} teams / {log.uniquePlayerCount} players / {log.exposureCount} exposures / {log.outrightCount} outrights
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Snapshots</h3>
          <div className="mt-3 grid gap-2">
            {snapshots.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">No snapshots yet. A snapshot is created before shared workbook replacement.</p>
            ) : (
              snapshots.slice(0, 5).map((snapshot) => (
                <div key={snapshot.id} className="rounded-2xl border border-slate-200 bg-white/60 p-3 text-sm dark:border-white/10 dark:bg-white/[0.04]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-black">{snapshot.reason}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {snapshot.teamCount} teams / {snapshot.exposureCount} exposures / {snapshot.outrightCount} outrights
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSnapshotToRestore(snapshot)}
                      disabled={needsAdmin && !isAdminUnlocked}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-black hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 dark:border-white/10 dark:hover:bg-white/[0.06]"
                      title={needsAdmin && !isAdminUnlocked ? 'Unlock admin mode to restore snapshots' : 'Restore snapshot'}
                    >
                      <RotateCcw size={14} />
                      Restore
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatDateTime(snapshot.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
