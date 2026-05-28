import { ChevronDown, FileSpreadsheet, PlusCircle, UploadCloud } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { DataSourceName, FantasyTeam, OutrightPosition, Player, SlateExposure, TeamSummary, Tournament, TournamentCalendarEvent } from '../../data/types';
import type { SlateOption, StorageStatus } from '../../storage/types';
import { Leaderboard } from '../Leaderboard';
import { LineupImportPanel } from '../LineupImportPanel';
import { PlayerPicker } from '../PlayerPicker';
import { TeamCards } from '../TeamCards';
import { TeamForm } from '../TeamForm';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { SlateManagerPanel } from './SlateManagerPanel';

interface TeamsPageProps {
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
  targetSlateLabel: string;
  onCalendarEventSelect: (eventId: string) => void;
  onCreateTeam: (name: string, manager: string) => void;
  onUpdateTeam: (teamId: string, name: string, manager: string) => void;
  onCancelEdit: () => void;
  onEditTeam: (team: FantasyTeam) => void;
  onExpandedTeamChange: (teamId?: string) => void;
  onDeleteTeam: (teamId: string) => void;
  onAddGolfer: (teamId: string, playerId: string) => void;
  onRemoveGolfer: (teamId: string, playerId: string) => void;
  onAppendImportedTeams: (teams: FantasyTeam[], extras: { exposures: SlateExposure[]; outrightPositions: OutrightPosition[] }) => void;
  onReplaceImportedTeams: (teams: FantasyTeam[], extras: { exposures: SlateExposure[]; outrightPositions: OutrightPosition[] }) => void;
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
  targetSlateLabel,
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
      <div className="grid gap-5">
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

        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-200/70 p-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-black tracking-tight">Fantasy team leaderboard</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Teams uploaded from workbook or created manually. Shared storage keeps the syndicate on one slate.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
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
            </div>
          </div>
        </Card>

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
        {!isLoading && players.length === 0 && <EmptyState title="No tournament players loaded" message="Refresh ESPN Live or switch to Mock mode from the status panel." />}

        <div className="grid gap-4">
          <button
            type="button"
            onClick={() => setShowUploadTools((current) => !current)}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-left font-black shadow-sm dark:border-white/10 dark:bg-white/[0.04]"
          >
            <span className="inline-flex items-center gap-2">
              <FileSpreadsheet size={18} className="text-emerald-500" />
              Workbook import
            </span>
            <ChevronDown size={18} className={showUploadTools ? 'rotate-180 transition' : 'transition'} />
          </button>
          {showUploadTools && (
            <LineupImportPanel
              onAppendTeams={onAppendImportedTeams}
              onReplaceTeams={onReplaceImportedTeams}
              canImport={canImportToSelectedSlate}
              targetSlateLabel={targetSlateLabel}
              requireReplaceConfirmation={storageStatus.isShared}
            />
          )}

          <button
            type="button"
            onClick={() => setShowManualTools((current) => !current)}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-left font-black shadow-sm dark:border-white/10 dark:bg-white/[0.04]"
          >
            <span className="inline-flex items-center gap-2">
              <PlusCircle size={18} className="text-sky-500" />
              Manual team tools
            </span>
            <ChevronDown size={18} className={showManualTools ? 'rotate-180 transition' : 'transition'} />
          </button>
          {showManualTools && (
            <div className="grid gap-4">
              <TeamForm
                editingTeam={editingTeam}
                onCreateTeam={onCreateTeam}
                onUpdateTeam={onUpdateTeam}
                onCancelEdit={onCancelEdit}
              />
              {players.length > 0 && <PlayerPicker teams={teams} players={players} onAddGolfer={onAddGolfer} />}
            </div>
          )}
        </div>

        {players.length > 0 && (
          <TeamCards
            teams={teams}
            players={players}
            sourceName={selectedSource}
            tournamentStatus={tournamentStatus}
            onEditTeam={onEditTeam}
            expandedTeamId={expandedTeamId}
            onExpandedTeamChange={onExpandedTeamChange}
            onDeleteTeam={onDeleteTeam}
            onRemoveGolfer={onRemoveGolfer}
          />
        )}
      </div>

      <div className="grid content-start gap-5">{dataStatusPanel}</div>
    </div>
  );
}
