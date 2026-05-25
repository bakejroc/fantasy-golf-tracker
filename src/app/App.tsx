import { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell, type AppTab } from '../components/AppShell';
import { DataStatusPanel } from '../components/DataStatusPanel';
import { DashboardHome } from '../components/DashboardHome';
import { Leaderboard } from '../components/Leaderboard';
import { LineupImportPanel } from '../components/LineupImportPanel';
import { PlayerLeaderboard } from '../components/PlayerLeaderboard';
import { PlayerPicker } from '../components/PlayerPicker';
import { TeamCards } from '../components/TeamCards';
import { TeamForm } from '../components/TeamForm';
import { espnSource } from '../data/sources/espnSource';
import { mockSource } from '../data/sources/mockSource';
import type { DataSourceName, FantasyTeam, Player, TeamSummary, Tournament, TournamentSource } from '../data/types';
import { getTeamTotalDraftKings } from '../scoring/draftKings';
import { createLocalStorageRepository, createLocalStorageStatus } from '../storage/localStorageRepository';
import { createTeam } from '../storage/teamFactory';
import { createTeamRepository } from '../storage/teamRepository';
import { displayRosterName, getMatchedGolferIds, getUnmatchedRosterIds, matchTeamRoster } from '../utils/playerMatching';

type SelectableDataSource = Extract<DataSourceName, 'mock' | 'espn'>;

const sources: Record<SelectableDataSource, TournamentSource> = {
  mock: mockSource,
  espn: espnSource,
};

const getInitialTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light';
  const savedTheme = window.localStorage.getItem('fantasy-golf-tracker:theme');
  if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const countStatuses = (team: FantasyTeam, playersById: Map<string, Player>) =>
  team.golferIds.reduce(
    (counts, playerId) => {
      const player = playersById.get(playerId);
      if (!player) return counts;
      if (player.status === 'active') counts.activeCount += 1;
      if (player.status === 'made-cut') counts.madeCutCount += 1;
      if (player.status === 'missed-cut') counts.missedCutCount += 1;
      if (player.status === 'withdrawn') counts.withdrawnCount += 1;
      return counts;
    },
    { activeCount: 0, madeCutCount: 0, missedCutCount: 0, withdrawnCount: 0 },
  );

export default function App() {
  const initialRepository = useMemo(() => createTeamRepository(), []);
  const [tournament, setTournament] = useState<Tournament>();
  const [selectedSource, setSelectedSource] = useState<SelectableDataSource>('espn');
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());
  const [teamRepository, setTeamRepository] = useState(initialRepository);
  const [storageStatus, setStorageStatus] = useState(initialRepository.status);
  const [teams, setTeams] = useState<FantasyTeam[]>([]);
  const [editingTeam, setEditingTeam] = useState<FantasyTeam>();
  const [isLoading, setIsLoading] = useState(true);
  const [isTeamsLoading, setIsTeamsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [lastSuccessfulLoadAt, setLastSuccessfulLoadAt] = useState<string>();
  const hasLoadedTeams = useRef(false);

  const source = sources[selectedSource];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('fantasy-golf-tracker:theme', theme);
  }, [theme]);

  const refreshTournament = async () => {
    setIsLoading(true);
    setError(undefined);
    try {
      const nextTournament = await source.fetchTournament();
      setTournament(nextTournament);
      setLastSuccessfulLoadAt(new Date().toISOString());
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Tournament data failed to load.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshTournament();
  }, [selectedSource]);

  useEffect(() => {
    let isActive = true;
    const repository = createTeamRepository();

    setTeamRepository(repository);
    setStorageStatus(repository.status);
    setIsTeamsLoading(true);

    repository
      .loadTeams()
      .then((loadedTeams) => {
        if (!isActive) return;
        setTeams(loadedTeams);
        setStorageStatus(repository.status);
      })
      .catch(async (caughtError) => {
        const message = caughtError instanceof Error ? caughtError.message : 'Shared storage failed to load.';
        const fallbackRepository = createLocalStorageRepository(
          createLocalStorageStatus('Supabase failed to load, so this browser is using LocalStorage fallback.', message),
        );
        const localTeams = await fallbackRepository.loadTeams();
        if (!isActive) return;
        setTeamRepository(fallbackRepository);
        setStorageStatus(fallbackRepository.status);
        setTeams(localTeams);
      })
      .finally(() => {
        if (!isActive) return;
        hasLoadedTeams.current = true;
        setIsTeamsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedTeams.current) return;

    let isActive = true;
    teamRepository.saveTeams(teams).catch(async (caughtError) => {
      const message = caughtError instanceof Error ? caughtError.message : 'Shared storage failed to save.';
      const fallbackRepository = createLocalStorageRepository(
        createLocalStorageStatus('Supabase failed to save, so changes are stored in this browser only.', message),
      );
      await fallbackRepository.saveTeams(teams);
      if (!isActive) return;
      setTeamRepository(fallbackRepository);
      setStorageStatus(fallbackRepository.status);
    });

    return () => {
      isActive = false;
    };
  }, [teamRepository, teams]);

  const summaries = useMemo<TeamSummary[]>(() => {
    if (!tournament) return [];
    const playersById = new Map(tournament.players.map((player) => [player.id, player]));
    return teams
      .map((team) => {
        const matches = matchTeamRoster(team, tournament.players, selectedSource);
        const matchedGolferIds = getMatchedGolferIds(matches);
        const matchedTeam = { ...team, golferIds: matchedGolferIds };

        return {
          team,
          matchedGolferIds,
          unmatchedRosterIds: getUnmatchedRosterIds(matches),
          totalPoints: getTeamTotalDraftKings(matchedTeam, tournament),
          ...countStatuses(matchedTeam, playersById),
        };
      })
      .sort((left, right) => right.totalPoints - left.totalPoints);
  }, [selectedSource, teams, tournament]);

  const unmatchedRosterNames = useMemo(
    () => Array.from(new Set(summaries.flatMap((summary) => summary.unmatchedRosterIds).map(displayRosterName))),
    [summaries],
  );

  const handleCreateTeam = (name: string, manager: string) => {
    setTeams((currentTeams) => [...currentTeams, createTeam(name, manager)]);
  };

  const handleUpdateTeam = (teamId: string, name: string, manager: string) => {
    setTeams((currentTeams) =>
      currentTeams.map((team) =>
        team.id === teamId
          ? {
              ...team,
              name: name.trim(),
              manager: manager.trim(),
              updatedAt: new Date().toISOString(),
            }
          : team,
      ),
    );
    setEditingTeam(undefined);
  };

  const handleDeleteTeam = (teamId: string) => {
    setTeams((currentTeams) => currentTeams.filter((team) => team.id !== teamId));
    if (editingTeam?.id === teamId) setEditingTeam(undefined);
  };

  const handleAddGolfer = (teamId: string, playerId: string) => {
    setTeams((currentTeams) =>
      currentTeams.map((team) =>
        team.id === teamId && !team.golferIds.includes(playerId)
          ? { ...team, golferIds: [...team.golferIds, playerId], updatedAt: new Date().toISOString() }
          : team,
      ),
    );
  };

  const handleRemoveGolfer = (teamId: string, playerId: string) => {
    setTeams((currentTeams) =>
      currentTeams.map((team) =>
        team.id === teamId ? { ...team, golferIds: team.golferIds.filter((id) => id !== playerId), updatedAt: new Date().toISOString() } : team,
      ),
    );
  };

  const handleAppendImportedTeams = (importedTeams: FantasyTeam[]) => {
    setTeams((currentTeams) => [...currentTeams, ...importedTeams]);
  };

  const handleReplaceImportedTeams = (importedTeams: FantasyTeam[]) => {
    setTeams(importedTeams);
    setEditingTeam(undefined);
  };

  const handleResetTeams = async () => {
    setIsTeamsLoading(true);
    try {
      const resetTeams = await teamRepository.resetTeams();
      setTeams(resetTeams);
      setStorageStatus(teamRepository.status);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Shared storage failed to reset.';
      const fallbackRepository = createLocalStorageRepository(
        createLocalStorageStatus('Supabase failed to reset, so this browser is using LocalStorage fallback.', message),
      );
      const localTeams = await fallbackRepository.resetTeams();
      setTeamRepository(fallbackRepository);
      setStorageStatus(fallbackRepository.status);
      setTeams(localTeams);
    } finally {
      setIsTeamsLoading(false);
    }
  };

  const dataStatusPanel = (
    <DataStatusPanel
      sourceName={source.name}
      description={source.description}
      selectedSource={selectedSource}
      onSourceChange={setSelectedSource}
      tournament={tournament}
      isLoading={isLoading}
      error={error}
      lastSuccessfulLoadAt={lastSuccessfulLoadAt}
      unmatchedRosterNames={unmatchedRosterNames}
      storageStatus={storageStatus}
      onRefresh={refreshTournament}
    />
  );

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      sourceName={source.name}
      theme={theme}
      onToggleTheme={() => setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))}
    >
      {activeTab === 'dashboard' && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <DashboardHome tournament={tournament} summaries={summaries} lastSuccessfulLoadAt={lastSuccessfulLoadAt} error={error} />
          <div className="grid content-start gap-4">
            {dataStatusPanel}
            <button onClick={handleResetTeams} disabled={isTeamsLoading} className="rounded-md border border-slate-200 bg-white px-3 py-2 font-semibold hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-slate-900 dark:hover:bg-slate-800">
              {isTeamsLoading ? 'Loading teams...' : 'Reset demo teams'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'teams' && (
        <div className="grid gap-5">
          <TeamForm
            editingTeam={editingTeam}
            onCreateTeam={handleCreateTeam}
            onUpdateTeam={handleUpdateTeam}
            onCancelEdit={() => setEditingTeam(undefined)}
          />
          {tournament && <PlayerPicker teams={teams} players={tournament.players} onAddGolfer={handleAddGolfer} />}
          {isLoading && <p className="rounded-lg bg-white p-6 text-center text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">Loading leaderboard...</p>}
          {!isLoading && tournament && teams.length > 0 && <Leaderboard summaries={summaries} players={tournament.players} />}
          {!isLoading && tournament && teams.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
              Create or import your first fantasy team to populate the leaderboard.
            </p>
          )}
          {tournament && (
            <TeamCards
              teams={teams}
              players={tournament.players}
              sourceName={selectedSource}
              onEditTeam={setEditingTeam}
              onDeleteTeam={handleDeleteTeam}
              onRemoveGolfer={handleRemoveGolfer}
            />
          )}
        </div>
      )}

      {activeTab === 'players' && <PlayerLeaderboard players={tournament?.players ?? []} />}

      {activeTab === 'upload' && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <LineupImportPanel onAppendTeams={handleAppendImportedTeams} onReplaceTeams={handleReplaceImportedTeams} />
          <div className="grid content-start gap-4">
            {dataStatusPanel}
            <button onClick={() => setActiveTab('teams')} className="rounded-md border border-slate-200 bg-white px-3 py-2 font-semibold hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:hover:bg-slate-800">
              View teams
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
