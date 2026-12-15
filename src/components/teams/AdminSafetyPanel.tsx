import { Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { SlateAuditLog, SlateSnapshot, StorageStatus } from '../../storage/types';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { ConfirmModal } from '../ui/ConfirmModal';

interface AdminSafetyPanelProps {
  storageStatus: StorageStatus;
  isAdminUnlocked: boolean;
  auditLogs: SlateAuditLog[];
  snapshots: SlateSnapshot[];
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
  auditLogs,
  snapshots,
  onRestoreSnapshot,
}: AdminSafetyPanelProps) {
  const [snapshotToRestore, setSnapshotToRestore] = useState<SlateSnapshot>();
  const needsAdmin = storageStatus.isShared;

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
              ? 'Only signed-in editors can change a shared slate.'
              : 'Local browser storage is editable on this device.'}
          </p>
        </div>
        <Chip tone={!needsAdmin || isAdminUnlocked ? 'good' : 'warn'}>{!needsAdmin || isAdminUnlocked ? 'Writes enabled' : 'Read-only shared slate'}</Chip>
      </div>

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
