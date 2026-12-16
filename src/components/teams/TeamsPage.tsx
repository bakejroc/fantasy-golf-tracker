import { PlusCircle, UploadCloud } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { DataSourceName, FantasyTeam, OutrightPosition, Player, SlateExposure, TeamSummary, Tournament, TournamentCalendarEvent } from '../../data/types';
import type { SlateAuditLog, SlateOption, SlateSnapshot, StorageStatus } from '../../storage/types';
import { Leaderboard } from '../Leaderboard';
import { LineupImportPanel } from '../LineupImportPanel';
import { PlayerPicker } from '../PlayerPicker';
import { TeamCards } from '../TeamCards';
import { TeamForm } from '../TeamForm';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { AdminSafetyPanel } from './AdminSafetyPanel';
import { SlateManagerPanel } from './SlateManagerPanel';

interface TeamsPageProps {
  readOnly?: boolean;
  teams: FantasyTeam[];
  players: Player[];
  summaries: TeamSummary[];
  selectedSource: DataSourceName;
  editingTeam?: FantasyTeam;
  expandedTeamId?: string;
  tournamentStatus: Tournament['status'];
  isLoading: boolean;
  dataStatusPanel: ReactNode;
  calendarEvents: TournamentCalendarEvent[];
  selectedCalendarEventId?: string;
  selectedSlate?: SlateOption;
  storageStatus: StorageStatus;
  calendarError?: string;
  isCalendarLoading: boolean;
  exposureCount: number;
  outrightCount: number;
  canImportToSelectedSlate: boolean;
  canEditSharedSlate: boolean;
  isAdminUnlocked: boolean;
  adminDisabledReason?: string;
  auditLogs: SlateAuditLog[];
  snapshots: SlateSnapshot[];
  targetSlateLabel: string;
  onRestoreSnapshot: (snapshotId: string) => void;
  onCalendarEventSelect: (eventId: string) => void;
  onCreateTeam: (name: string, manager: string) => void;
  onUpdateTeam: (teamId: string, name: string, manager: string) => void;
  onCancelEdit: () => void;
  onEditTeam: (team: FantasyTeam) => void;
  onExpandedTeamChange: (teamId?: string) => void;
  onDeleteTeam: (teamId: string) => void;
  onAddGolfer: (teamId: string, playerId: string) => void;
  onRemoveGolfer: (teamId: string, playerId: string) => void;
  onAppendImportedTeams: (teams: FantasyTeam[], extras: { exposures: SlateExposure[]; outrightPositions: OutrightPosition[] }) => Promise<boolean>;
  onReplaceImportedTeams: (teams: FantasyTeam[], extras: { exposures: SlateExposure[]; outrightPositions: OutrightPosition[] }) => Promise<boolean>;
}

export function TeamsPage({
  teams,
  players,
  summaries,
  selectedSource,
  editingTeam,
  expandedTeamId,
  tournamentStatus,
  isLoading,
  dataStatusPanel,
  calendarEvents,
  selectedCalendarEventId,
  selectedSlate,
  storageStatus,
  calendarError,
  isCalendarLoading,
  exposureCount,
  outrightCount,
  canImportToSelectedSlate,
  canEditSharedSlate,
  isAdminUnlocked,
  readOnly = false,
  adminDisabledReason,
  auditLogs,
  snapshots,
  targetSlateLabel,
  onRestoreSnapshot,
  onCalendarEventSelect,
  onCreateTeam,
  onUpdateTeam,
  onCancelEdit,
  onEditTeam,
  onExpandedTeamChange,
  onDeleteTeam,
  onAddGolfer,
  onRemoveGolfer,
  onAppendImportedTeams,
  onReplaceImportedTeams,
}: TeamsPageProps) {
  const [showManualTools, setShowManualTools] = useState(false);
  const [showUploadTools, setShowUploadTools] = useState(false);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid min-w-0 content-start gap-4">
        <details className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
          <summary className="cursor-pointer font-semibold">Search the tournament calendar</summary>
        <SlateManagerPanel
          events={calendarEvents}
          selectedEventId={selectedCalendarEventId}
          selectedSlate={selectedSlate}
          storageStatus={storageStatus}
          calendarError={calendarError}
          isCalendarLoading={isCalendarLoading}
          teamCount={teams.length}
          exposureCount={exposureCount}
          outrightCount={outrightCount}
          onEventSelect={onCalendarEventSelect}
        />

        </details>
        {storageStatus.isShared && !readOnly && <details className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
          <summary className="cursor-pointer font-semibold">Change history and snapshots</summary>
        <AdminSafetyPanel
          key={selectedSlate?.id}
          storageStatus={storageStatus}
          isAdminUnlocked={isAdminUnlocked}
          auditLogs={auditLogs}
          snapshots={snapshots}
          onRestoreSnapshot={onRestoreSnapshot}
        />
        </details>}

        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-200/70 p-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-black tracking-tight">Fantasy team leaderboard</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {teams.length} lineups · {selectedSlate?.label ?? targetSlateLabel}
              </p>
            </div>
            {!readOnly && <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowUploadTools((current) => !current)}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-blue-600 px-4 py-2 text-sm font-black text-white shadow-glow"
              >
                <UploadCloud size={16} />
                Upload workbook
              </button>
              <button
                type="button"
                onClick={() => setShowManualTools((current) => !current)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-black hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
              >
                <PlusCircle size={16} />
                Manual tools
              </button>
            </div>}
          </div>
        </Card>

        {showUploadTools && (
          <LineupImportPanel
            players={players}
            currentTeams={teams}
            key={`${selectedSlate?.id ?? 'local'}:${selectedCalendarEventId ?? 'none'}`}
            onAppendTeams={onAppendImportedTeams}
            onReplaceTeams={onReplaceImportedTeams}
            canImport={canImportToSelectedSlate && canEditSharedSlate}
            targetSlateLabel={targetSlateLabel}
            requireReplaceConfirmation={storageStatus.isShared}
            disabledReason={adminDisabledReason}
          />
        )}

        {(showManualTools || editingTeam) && (
          <div className="grid gap-4">
            <TeamForm
              key={selectedSlate?.id}
              editingTeam={editingTeam}
              canEdit={canEditSharedSlate}
              disabledReason={adminDisabledReason}
              onCreateTeam={onCreateTeam}
              onUpdateTeam={onUpdateTeam}
              onCancelEdit={onCancelEdit}
            />
            {players.length > 0 && <PlayerPicker teams={teams} players={players} canEdit={canEditSharedSlate} disabledReason={adminDisabledReason} onAddGolfer={onAddGolfer} />}
          </div>
        )}

        {isLoading && <EmptyState title="Loading leaderboard" message="Tournament data is loading. Team storage remains available while scoring refreshes." />}
        {!isLoading && players.length > 0 && teams.length > 0 && (
          <Leaderboard
            summaries={summaries}
            players={players}
            tournamentStatus={tournamentStatus}
            expandedTeamId={expandedTeamId}
            onExpandedTeamChange={onExpandedTeamChange}
          />
        )}
        {!isLoading && players.length > 0 && teams.length === 0 && (
          <EmptyState title="No fantasy teams yet" message="Import the weekly workbook or create a team manually to populate the leaderboard." />
        )}
        {!isLoading && players.length === 0 && <EmptyState title="No tournament players loaded" message="Saved lineups are available below. Scores will appear when the field is published." />}

        {teams.length > 0 && (
          <TeamCards key={selectedSlate?.id}
            teams={teams}
            players={players}
            sourceName={selectedSource}
            tournamentStatus={tournamentStatus}
            canEdit={canEditSharedSlate}
            onEditTeam={onEditTeam}
            expandedTeamId={expandedTeamId}
            onExpandedTeamChange={onExpandedTeamChange}
            onDeleteTeam={onDeleteTeam}
            onRemoveGolfer={onRemoveGolfer}
          />
        )}
      </div>

      <div className="grid min-w-0 content-start gap-5">{dataStatusPanel}</div>
    </div>
  );
}
