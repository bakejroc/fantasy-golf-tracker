import { useEffect, useMemo, useState } from 'react';
import { DataStatusPanel } from '../components/DataStatusPanel';
import { Leaderboard } from '../components/Leaderboard';
import { LineupImportPanel } from '../components/LineupImportPanel';
import { PlayerPicker } from '../components/PlayerPicker';
import { TeamCards } from '../components/TeamCards';
import { TeamForm } from '../components/TeamForm';
import { TournamentHeader } from '../components/TournamentHeader';
import { espnSource } from '../data/sources/espnSource';
import { mockSource } from '../data/sources/mockSource';
import type { DataSourceName, FantasyTeam, Player, TeamSummary, Tournament, TournamentSource } from '../data/types';
import { getTeamTotalDraftKings } from '../scoring/draftKings';
import { createTeam, loadTeams, resetTeams, saveTeams } from '../storage/localStorage';
import { displayRosterName, getMatchedGolferIds, getUnmatchedRosterIds, matchTeamRoster } from '../utils/playerMatching';

type SelectableDataSource = Extract<DataSourceName, 'mock' | 'espn'>;

const sources: Record<SelectableDataSource, TournamentSource> = {
  mock: mockSource,
  espn: espnSource,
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
  const [tournament, setTournament] = useState<Tournament>();
  const [selectedSource, setSelectedSource] = useState<SelectableDataSource>('mock');
  const [teams, setTeams] = useState<FantasyTeam[]>(() => loadTeams());
  const [editingTeam, setEditingTeam] = useState<FantasyTeam>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [lastSuccessfulLoadAt, setLastSuccessfulLoadAt] = useState<string>();

  const source = sources[selectedSource];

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
    saveTeams(teams);
  }, [teams]);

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

  return (
    <main className="min-h-screen bg-[#f4f7f0] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-5">
        {tournament ? (
          <TournamentHeader tournament={tournament} />
        ) : (
          <div className="rounded-lg bg-ink px-5 py-8 text-white shadow-soft">
            <p className="text-lg font-semibold">{isLoading ? 'Loading tournament data...' : 'Tournament unavailable'}</p>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid gap-5">
            <TeamForm
              editingTeam={editingTeam}
              onCreateTeam={handleCreateTeam}
              onUpdateTeam={handleUpdateTeam}
              onCancelEdit={() => setEditingTeam(undefined)}
            />

            <LineupImportPanel onAppendTeams={handleAppendImportedTeams} onReplaceTeams={handleReplaceImportedTeams} />

            {tournament && <PlayerPicker teams={teams} players={tournament.players} onAddGolfer={handleAddGolfer} />}

            {isLoading && <p className="rounded-lg bg-white p-6 text-center text-stone-600 shadow-sm">Loading leaderboard...</p>}
            {!isLoading && tournament && teams.length > 0 && <Leaderboard summaries={summaries} players={tournament.players} />}
            {!isLoading && tournament && teams.length === 0 && (
              <p className="rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center text-stone-600">
                Create your first fantasy team to populate the leaderboard.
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

          <div className="grid content-start gap-5">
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
              onRefresh={refreshTournament}
            />
            <button onClick={() => setTeams(resetTeams())} className="rounded-md border border-stone-300 bg-white px-3 py-2 font-semibold hover:bg-stone-50">
              Reset demo teams
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
