import { useEffect, useMemo, useRef, useState } from 'react';
import { DataStatusPanel } from '../components/DataStatusPanel';
import { DashboardPage } from '../components/dashboard/DashboardPage';
import { ExposurePage } from '../components/exposure/ExposurePage';
import { AppShell, type AppTab } from '../components/layout/AppShell';
import { PlayersPage } from '../components/players/PlayersPage';
import { TeamsPage } from '../components/teams/TeamsPage';
import { tournamentFromCalendarEvent } from '../data/espnAdapter';
import { espnSource } from '../data/sources/espnSource';
import { mockSource } from '../data/sources/mockSource';
import type { DataSourceName, FantasyTeam, OutrightPosition, Player, SlateExposure, TeamSummary, Tournament, TournamentCalendarEvent, TournamentSource } from '../data/types';
import { getTeamTotalDraftKings } from '../scoring/draftKings';
import { createLocalStorageRepository, createLocalStorageStatus } from '../storage/localStorageRepository';
import { ACTIVE_SLATE_ID, getPreferredSlateId } from '../storage/slateHelpers';
import { createTeam } from '../storage/teamFactory';
import { createTeamRepository } from '../storage/teamRepository';
import type { SlateAuditInput, SlateAuditLog, SlateExtras, SlateOption, SlateSnapshot } from '../storage/types';
import type { SharedRole } from './sharedAccess';
import { displayRosterName, getMatchedGolferIds, getUnmatchedRosterIds, matchTeamRoster } from '../utils/playerMatching';
import { canWriteSharedTournamentSlate, getDefaultTournamentCalendarEventId, getTournamentCalendarLabel } from '../utils/slateManager';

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

const CALENDAR_EVENT_STORAGE_KEY = 'fantasy-golf-tracker:selected-calendar-event';

const getInitialCalendarEventId = (): string | undefined => {
  if (typeof window === 'undefined') return undefined;
  return window.localStorage.getItem(CALENDAR_EVENT_STORAGE_KEY) ?? undefined;
};

const countStatuses = (team: FantasyTeam, playersById: Map<string, Player>) =>
  team.golferIds.reduce(
    (counts, playerId) => {
      const player = playersById.get(playerId);
      if (!player) return counts;
      if (player.status === 'scheduled') counts.scheduledCount += 1;
      if (player.status === 'active') counts.activeCount += 1;
      if (player.status === 'made-cut') counts.madeCutCount += 1;
      if (player.status === 'missed-cut') counts.missedCutCount += 1;
      if (player.status === 'withdrawn') counts.withdrawnCount += 1;
      return counts;
    },
    { scheduledCount: 0, activeCount: 0, madeCutCount: 0, missedCutCount: 0, withdrawnCount: 0 },
  );

const getSlateExtras = (exposures: SlateExposure[], outrightPositions: OutrightPosition[]): SlateExtras => ({
  exposures,
  outrightPositions,
});

export default function App({ sharedRole }: { sharedRole?: SharedRole }) {
  const initialRepository = useMemo(() => createTeamRepository(sharedRole), [sharedRole]);
  const [tournament, setTournament] = useState<Tournament>();
  const [selectedSource, setSelectedSource] = useState<SelectableDataSource>('espn');
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());
  const [teamRepository, setTeamRepository] = useState(initialRepository);
  const [storageStatus, setStorageStatus] = useState(initialRepository.status);
  const [slateOptions, setSlateOptions] = useState<SlateOption[]>([]);
  const [selectedSlateId, setSelectedSlateId] = useState(ACTIVE_SLATE_ID);
  const [calendarEvents, setCalendarEvents] = useState<TournamentCalendarEvent[]>([]);
  const [selectedCalendarEventId, setSelectedCalendarEventId] = useState<string | undefined>(() => getInitialCalendarEventId());
  const [teams, setTeams] = useState<FantasyTeam[]>([]);
  const [slateExposures, setSlateExposures] = useState<SlateExposure[]>([]);
  const [outrightPositions, setOutrightPositions] = useState<OutrightPosition[]>([]);
  const [auditLogs, setAuditLogs] = useState<SlateAuditLog[]>([]);
  const [snapshots, setSnapshots] = useState<SlateSnapshot[]>([]);
  const [sharedLoadFailed, setSharedLoadFailed] = useState(false);
  const [editingTeam, setEditingTeam] = useState<FantasyTeam>();
  const [expandedTeamId, setExpandedTeamId] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [isTeamsLoading, setIsTeamsLoading] = useState(true);
  const [isCalendarLoading, setIsCalendarLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [calendarError, setCalendarError] = useState<string>();
  const [lastSuccessfulLoadAt, setLastSuccessfulLoadAt] = useState<string>();
  const hasLoadedTeams = useRef(false);
  const isLoadingSlateTeams = useRef(false);
  const hasUserSelectedSlate = useRef(false);
  const lastTeamWriteAt = useRef(0);
  const tournamentRequestId = useRef(0);

  const source = sources[selectedSource];
  const selectedSlate = useMemo(
    () => slateOptions.find((option) => option.id === selectedSlateId),
    [selectedSlateId, slateOptions],
  );
  const viewingEventId = sharedRole === 'viewer' ? selectedSlate?.sourceEventId : selectedCalendarEventId;
  const selectedCalendarEvent = useMemo(
    () => calendarEvents.find((event) => event.sourceEventId === viewingEventId),
    [calendarEvents, viewingEventId],
  );
  const selectableCalendarEvents = sharedRole === 'viewer'
    ? calendarEvents.filter((event) => slateOptions.some((slate) => slate.source === 'espn' && slate.sourceEventId === event.sourceEventId))
    : calendarEvents;
  const canImportToSelectedSlate = canWriteSharedTournamentSlate(
    storageStatus.isShared, selectedCalendarEventId, selectedSlate, isTeamsLoading || isLoadingSlateTeams.current,
  );
  const isSelectedEventPending = storageStatus.isShared && Boolean(selectedCalendarEventId) && !canImportToSelectedSlate;
  const canEditSharedSlate = !storageStatus.isShared || (
    sharedRole === 'editor' && !isSelectedEventPending && !sharedLoadFailed
    && !isTeamsLoading && !isLoadingSlateTeams.current
  );
  const adminDisabledReason = sharedLoadFailed
    ? 'Shared storage is unavailable. Reload before editing.'
    : isSelectedEventPending ? 'Wait for the selected tournament slate to load before changing lineups.'
    : storageStatus.isShared && sharedRole !== 'editor' ? 'Your account has read-only access.' : undefined;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('fantasy-golf-tracker:theme', theme);
  }, [theme]);

  useEffect(() => {
    if (selectedCalendarEventId) window.localStorage.setItem(CALENDAR_EVENT_STORAGE_KEY, selectedCalendarEventId);
  }, [selectedCalendarEventId]);

  const refreshTournament = async () => {
    const requestId = ++tournamentRequestId.current;
    setIsLoading(true);
    setError(undefined);
    try {
      const nextTournament =
        selectedSource === 'espn' && selectedCalendarEvent && source.fetchTournamentForCalendarEvent
          ? await source.fetchTournamentForCalendarEvent(selectedCalendarEvent)
          : await source.fetchTournament();
      if (requestId !== tournamentRequestId.current) return;
      setTournament(nextTournament);
      setLastSuccessfulLoadAt(new Date().toISOString());
    } catch (caughtError) {
      if (requestId !== tournamentRequestId.current) return;
      const message = caughtError instanceof Error ? caughtError.message : 'Tournament data failed to load.';
      if (selectedSource === 'espn' && selectedCalendarEvent) {
        setTournament(tournamentFromCalendarEvent(selectedCalendarEvent, new Date().toISOString()));
        setError(`Leaderboard unavailable for ${selectedCalendarEvent.name}. Slate uploads still work. ${message}`);
      } else {
        setError(message);
      }
    } finally {
      if (requestId === tournamentRequestId.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    // Never label a previous source or event's scores as the new selection.
    setTournament(undefined);
    setLastSuccessfulLoadAt(undefined);
    void refreshTournament();
    return () => {
      tournamentRequestId.current += 1;
    };
  }, [selectedSource, selectedCalendarEvent?.sourceEventId]);

  useEffect(() => {
    if (selectedSource !== 'espn' || !source.fetchCalendar) {
      setCalendarEvents([]);
      setCalendarError(undefined);
      return;
    }

    let isActive = true;
    setIsCalendarLoading(true);
    setCalendarError(undefined);

    source
      .fetchCalendar()
      .then((events) => {
        if (!isActive) return;
        setCalendarEvents(events);
        setSelectedCalendarEventId((currentEventId) => {
          return getDefaultTournamentCalendarEventId(events, currentEventId);
        });
      })
      .catch((caughtError) => {
        if (!isActive) return;
        setCalendarError(caughtError instanceof Error ? caughtError.message : 'ESPN calendar failed to load.');
      })
      .finally(() => {
        if (!isActive) return;
        setIsCalendarLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [selectedSource, source]);

  useEffect(() => {
    let isActive = true;
    const repository = initialRepository;

    setTeamRepository(repository);
    setStorageStatus(repository.status);
    setIsTeamsLoading(true);

    const loadInitialTeams = async () => {
      try {
        const options = await repository.listSlates();
        const initialSlateId = getPreferredSlateId(options);
        const loadedTeams = await repository.loadTeams(initialSlateId);
        const extras = await repository.loadSlateExtras(initialSlateId);
        if (!isActive) return;
        setSlateOptions(options);
        setSelectedSlateId(initialSlateId);
        setTeams(loadedTeams);
        setSlateExposures(extras.exposures);
        setOutrightPositions(extras.outrightPositions);
        setStorageStatus(repository.status);
      } catch (caughtError) {
        const message = caughtError instanceof Error ? caughtError.message : 'Shared storage failed to load.';
        if (repository.status.isShared) {
          if (isActive) {
            setSharedLoadFailed(true);
            setStorageStatus({ ...repository.status, error: 'Shared storage unavailable. Nothing was saved locally.' });
          }
          return;
        }
        const fallbackRepository = createLocalStorageRepository(
          createLocalStorageStatus('Supabase failed to load, so this browser is using LocalStorage fallback.', message),
        );
        const options = await fallbackRepository.listSlates();
        const localTeams = await fallbackRepository.loadTeams();
        const localExtras = await fallbackRepository.loadSlateExtras();
        if (!isActive) return;
        setTeamRepository(fallbackRepository);
        setStorageStatus(fallbackRepository.status);
        setSlateOptions(options);
        setSelectedSlateId(ACTIVE_SLATE_ID);
        setTeams(localTeams);
        setSlateExposures(localExtras.exposures);
        setOutrightPositions(localExtras.outrightPositions);
      } finally {
        if (!isActive) return;
        hasLoadedTeams.current = true;
        setIsTeamsLoading(false);
      }
    };

    void loadInitialTeams();

    return () => {
      isActive = false;
    };
  }, [initialRepository]);

  useEffect(() => {
    if (!hasLoadedTeams.current) return;

    let isActive = true;
    isLoadingSlateTeams.current = true;
    const loadStartedAt = Date.now();
    setIsTeamsLoading(true);

    Promise.all([teamRepository.loadTeams(selectedSlateId), teamRepository.loadSlateExtras(selectedSlateId)])
      .then(([loadedTeams, extras]) => {
        if (!isActive) return;
        if (lastTeamWriteAt.current > loadStartedAt) return;
        setSharedLoadFailed(false);
        setTeams(loadedTeams);
        setSlateExposures(extras.exposures);
        setOutrightPositions(extras.outrightPositions);
      })
      .catch(async (caughtError) => {
        const message = caughtError instanceof Error ? caughtError.message : 'Selected slate failed to load.';
        if (teamRepository.status.isShared) {
          if (isActive) {
            setSharedLoadFailed(true);
            setTeams([]);
            setSlateExposures([]);
            setOutrightPositions([]);
            setStorageStatus({ ...teamRepository.status, error: 'Could not load this shared slate. Editing is disabled.' });
          }
          return;
        }
        const fallbackRepository = createLocalStorageRepository(
          createLocalStorageStatus('Selected Supabase slate failed, so this browser is using LocalStorage fallback.', message),
        );
        const localTeams = await fallbackRepository.loadTeams();
        const localExtras = await fallbackRepository.loadSlateExtras();
        if (!isActive) return;
        setTeamRepository(fallbackRepository);
        setStorageStatus(fallbackRepository.status);
        setSlateOptions(await fallbackRepository.listSlates());
        setSelectedSlateId(ACTIVE_SLATE_ID);
        setTeams(localTeams);
        setSlateExposures(localExtras.exposures);
        setOutrightPositions(localExtras.outrightPositions);
      })
      .finally(() => {
        if (!isActive) return;
        isLoadingSlateTeams.current = false;
        setIsTeamsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [selectedSlateId, teamRepository]);

  const refreshSafetyRecords = async () => {
    if (!storageStatus.isShared) {
      setAuditLogs([]);
      setSnapshots([]);
      return;
    }

    try {
      const [nextAuditLogs, nextSnapshots] = await Promise.all([
        teamRepository.loadAuditLogs(selectedSlateId),
        teamRepository.loadSlateSnapshots(selectedSlateId),
      ]);
      setAuditLogs(nextAuditLogs);
      setSnapshots(nextSnapshots);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not load audit/snapshot data.';
      setStorageStatus((currentStatus) => ({ ...currentStatus, error: message }));
    }
  };

  useEffect(() => {
    if (!hasLoadedTeams.current) return;
    void refreshSafetyRecords();
  }, [selectedSlateId, storageStatus.isShared, teamRepository]);

  useEffect(() => {
    if (!tournament || selectedCalendarEventId || selectedSource !== 'espn' || !storageStatus.isShared || sharedRole !== 'editor') return;

    let isActive = true;
    teamRepository
      .ensureSlateForTournament(tournament, selectedSource)
      .then((option) => {
        if (!isActive) return;
        setSlateOptions((currentOptions) => {
          const withoutDuplicate = currentOptions.filter((currentOption) => currentOption.id !== option.id);
          return [option, ...withoutDuplicate];
        });
        setSelectedSlateId((currentSlateId) => {
          if (hasUserSelectedSlate.current && currentSlateId !== ACTIVE_SLATE_ID) return currentSlateId;
          if (currentSlateId !== option.id) isLoadingSlateTeams.current = true;
          return option.id;
        });
      })
      .catch((caughtError) => {
        const message = caughtError instanceof Error ? caughtError.message : 'Tournament slate could not be prepared.';
        setStorageStatus((currentStatus) => ({ ...currentStatus, error: message }));
      });

    return () => {
      isActive = false;
    };
  }, [selectedCalendarEventId, selectedSource, storageStatus.isShared, teamRepository, tournament, sharedRole]);

  useEffect(() => {
    if (!selectedCalendarEvent || selectedSource !== 'espn' || !storageStatus.isShared || sharedRole !== 'editor') return;

    let isActive = true;
    teamRepository
      .ensureSlateForCalendarEvent(selectedCalendarEvent, selectedSource)
      .then((option) => {
        if (!isActive) return;
        setSlateOptions((currentOptions) => {
          const withoutDuplicate = currentOptions.filter((currentOption) => currentOption.id !== option.id);
          return [option, ...withoutDuplicate];
        });
        setSelectedSlateId((currentSlateId) => {
          if (currentSlateId !== option.id) isLoadingSlateTeams.current = true;
          return option.id;
        });
      })
      .catch((caughtError) => {
        const message = caughtError instanceof Error ? caughtError.message : 'Tournament slate could not be prepared.';
        setStorageStatus((currentStatus) => ({ ...currentStatus, error: message }));
      });

    return () => {
      isActive = false;
    };
  }, [selectedCalendarEvent, selectedSource, storageStatus.isShared, teamRepository, sharedRole]);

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

  const denySharedWrite = () => {
    setStorageStatus((currentStatus) => ({
      ...currentStatus,
      error: adminDisabledReason ?? 'The selected slate cannot be edited right now.',
    }));
  };

  const recordAudit = (input: SlateAuditInput) => {
    if (!storageStatus.isShared) return;
    teamRepository
      .recordAuditLog(input, selectedSlateId)
      .then(refreshSafetyRecords)
      .catch((caughtError) => {
        const message = caughtError instanceof Error ? caughtError.message : 'Audit log could not be recorded.';
        setStorageStatus((currentStatus) => ({ ...currentStatus, error: message }));
      });
  };

  const persistTeams = async (nextTeams: FantasyTeam[]) => {
    try {
      await teamRepository.saveTeams(nextTeams, selectedSlateId);
      setStorageStatus(teamRepository.status);
      return true;
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Shared storage failed to save.';
      if (teamRepository.status.isShared) {
        setSharedLoadFailed(true);
        setStorageStatus({ ...teamRepository.status, error: 'Shared save failed. Reload the slate before retrying.' });
        return false;
      }
      const fallbackRepository = createLocalStorageRepository(
        createLocalStorageStatus('Supabase failed to save, so changes are stored in this browser only.', message),
      );
      await fallbackRepository.saveTeams(nextTeams);
      setTeamRepository(fallbackRepository);
      setStorageStatus(fallbackRepository.status);
      return true;
    }
  };

  const applyUserTeamChange = (nextTeams: FantasyTeam[]) => {
    lastTeamWriteAt.current = Date.now();
    setTeams(nextTeams);
  };

  const handleCreateTeam = (name: string, manager: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const nextTeam = createTeam(name, manager);
    const nextTeams = [...teams, nextTeam];
    applyUserTeamChange(nextTeams);
    void persistTeams(nextTeams);
    recordAudit({
      action: 'manual_team_create',
      source: 'manual',
      message: `Created ${nextTeam.name}.`,
      teams: nextTeams,
      extras: getSlateExtras(slateExposures, outrightPositions),
    });
  };

  const handleUpdateTeam = (teamId: string, name: string, manager: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const nextTeams = teams.map((team) =>
        team.id === teamId
          ? {
              ...team,
              name: name.trim(),
              manager: manager.trim(),
              updatedAt: new Date().toISOString(),
            }
          : team,
      );
    applyUserTeamChange(nextTeams);
    setEditingTeam(undefined);
    void persistTeams(nextTeams);
    recordAudit({
      action: 'manual_team_update',
      source: 'manual',
      message: `Updated ${name.trim()}.`,
      teams: nextTeams,
      extras: getSlateExtras(slateExposures, outrightPositions),
    });
  };

  const handleDeleteTeam = (teamId: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const deletedTeam = teams.find((team) => team.id === teamId);
    const nextTeams = teams.filter((team) => team.id !== teamId);
    applyUserTeamChange(nextTeams);
    if (editingTeam?.id === teamId) setEditingTeam(undefined);
    void persistTeams(nextTeams);
    recordAudit({
      action: 'manual_team_delete',
      source: 'manual',
      message: `Deleted ${deletedTeam?.name ?? 'a team'}.`,
      teams: nextTeams,
      extras: getSlateExtras(slateExposures, outrightPositions),
    });
  };

  const handleAddGolfer = (teamId: string, playerId: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const nextTeams = teams.map((team) =>
        team.id === teamId && !team.golferIds.includes(playerId)
          ? { ...team, golferIds: [...team.golferIds, playerId], updatedAt: new Date().toISOString() }
          : team,
      );
    applyUserTeamChange(nextTeams);
    void persistTeams(nextTeams);
    recordAudit({
      action: 'golfer_add',
      source: 'manual',
      message: 'Added a golfer to a manual team.',
      teams: nextTeams,
      extras: getSlateExtras(slateExposures, outrightPositions),
    });
  };

  const handleRemoveGolfer = (teamId: string, playerId: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const nextTeams = teams.map((team) =>
        team.id === teamId ? { ...team, golferIds: team.golferIds.filter((id) => id !== playerId), updatedAt: new Date().toISOString() } : team,
      );
    applyUserTeamChange(nextTeams);
    void persistTeams(nextTeams);
    recordAudit({
      action: 'golfer_remove',
      source: 'manual',
      message: 'Removed a golfer from a manual team.',
      teams: nextTeams,
      extras: getSlateExtras(slateExposures, outrightPositions),
    });
  };

  const saveImportedExtras = async (exposures: SlateExposure[], positions: OutrightPosition[]): Promise<SlateExtras | undefined> => {
    // A lineup-only workbook is not permission to clear existing exposure data.
    if (!exposures.length && !positions.length) return getSlateExtras(slateExposures, outrightPositions);
    const extras = { exposures, outrightPositions: positions };
    try {
      await teamRepository.saveSlateExtras(extras, selectedSlateId);
      setSlateExposures(exposures);
      setOutrightPositions(positions);
      return extras;
    } catch {
      if (storageStatus.isShared) setSharedLoadFailed(true);
      setStorageStatus((status) => ({ ...status, error: 'Lineups saved, but Sheet 2 did not fully save. Reload and verify the slate before retrying.' }));
      return undefined;
    }
  };

  const handleAppendImportedTeams = async (importedTeams: FantasyTeam[], extras: { exposures: SlateExposure[]; outrightPositions: OutrightPosition[] }) => {
    if (!canEditSharedSlate || !canImportToSelectedSlate) {
      denySharedWrite();
      return false;
    }
    const nextTeams = [...teams, ...importedTeams];
    if (!await persistTeams(nextTeams)) return false;
    applyUserTeamChange(nextTeams);
    const savedExtras = await saveImportedExtras(extras.exposures, extras.outrightPositions);
    if (!savedExtras) return false;
    recordAudit({
      action: 'workbook_append',
      source: 'workbook',
      message: `Imported ${importedTeams.length} workbook lineup${importedTeams.length === 1 ? '' : 's'} into ${targetSlateLabel}.`,
      teams: nextTeams,
      extras: savedExtras,
    });
    return true;
  };

  const handleReplaceImportedTeams = async (importedTeams: FantasyTeam[], extras: { exposures: SlateExposure[]; outrightPositions: OutrightPosition[] }) => {
    if (!canEditSharedSlate || !canImportToSelectedSlate) {
      denySharedWrite();
      return false;
    }
    if (storageStatus.isShared) {
      try {
        await teamRepository.createSlateSnapshot(`Before workbook replace for ${targetSlateLabel}`, selectedSlateId);
        await refreshSafetyRecords();
      } catch (caughtError) {
        const message = caughtError instanceof Error ? caughtError.message : 'Snapshot failed, so replace was stopped.';
        setStorageStatus((currentStatus) => ({ ...currentStatus, error: message }));
        return false;
      }
    }
    if (!await persistTeams(importedTeams)) return false;
    applyUserTeamChange(importedTeams);
    const savedExtras = await saveImportedExtras(extras.exposures, extras.outrightPositions);
    if (!savedExtras) return false;
    setEditingTeam(undefined);
    setExpandedTeamId(importedTeams[0]?.id);
    recordAudit({
      action: 'workbook_replace',
      source: 'workbook',
      message: `Replaced ${targetSlateLabel} with ${importedTeams.length} workbook lineup${importedTeams.length === 1 ? '' : 's'}.`,
      teams: importedTeams,
      extras: savedExtras,
    });
    return true;
  };

  const handleDashboardTeamSelect = (teamId: string) => {
    setExpandedTeamId(teamId);
    setActiveTab('teams');
  };

  const handleResetTeams = async () => {
    if (storageStatus.isShared) {
      setStorageStatus({
        ...storageStatus,
        error: 'Demo reset is disabled for shared Supabase slates so uploaded lineups are not overwritten.',
      });
      return;
    }

    setIsTeamsLoading(true);
    try {
      const resetTeams = await teamRepository.resetTeams(selectedSlateId);
      applyUserTeamChange(resetTeams);
      setStorageStatus(teamRepository.status);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Shared storage failed to reset.';
      const fallbackRepository = createLocalStorageRepository(
        createLocalStorageStatus('Supabase failed to reset, so this browser is using LocalStorage fallback.', message),
      );
      const localTeams = await fallbackRepository.resetTeams();
      setTeamRepository(fallbackRepository);
      setStorageStatus(fallbackRepository.status);
      applyUserTeamChange(localTeams);
    } finally {
      setIsTeamsLoading(false);
    }
  };

  const handleSlateChange = (slateId: string) => {
    if (slateId === selectedSlateId) return;
    const nextSlate = slateOptions.find((option) => option.id === slateId);
    if (nextSlate?.source === 'espn' && nextSlate.sourceEventId) {
      setSelectedSource('espn');
      setError(undefined);
      setSelectedCalendarEventId(nextSlate.sourceEventId);
      window.localStorage.setItem(CALENDAR_EVENT_STORAGE_KEY, nextSlate.sourceEventId);
    }
    hasUserSelectedSlate.current = true;
    isLoadingSlateTeams.current = true;
    setSelectedSlateId(slateId);
  };

  const handleCalendarEventSelect = (eventId: string) => {
    if (sharedRole === 'viewer') {
      const match = slateOptions.find((option) => option.source === 'espn' && option.sourceEventId === eventId);
      if (match) handleSlateChange(match.id);
      return;
    }
    setSelectedSource('espn');
    setError(undefined);
    setSelectedCalendarEventId(eventId);
    window.localStorage.setItem(CALENDAR_EVENT_STORAGE_KEY, eventId);
  };

  const handleRestoreSnapshot = async (snapshotId: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }

    try {
      const restored = await teamRepository.restoreSlateSnapshot(snapshotId, selectedSlateId);
      applyUserTeamChange(restored.teams);
      setSlateExposures(restored.extras.exposures);
      setOutrightPositions(restored.extras.outrightPositions);
      recordAudit({
        action: 'snapshot_restore',
        source: 'snapshot',
        message: `Restored a snapshot for ${targetSlateLabel}.`,
        teams: restored.teams,
        extras: restored.extras,
      });
      await refreshSafetyRecords();
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Snapshot restore failed.';
      setStorageStatus((currentStatus) => ({ ...currentStatus, error: message }));
    }
  };

  const targetSlateLabel = getTournamentCalendarLabel(selectedCalendarEvent);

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
      slateOptions={slateOptions}
      selectedSlateId={selectedSlateId}
      onSlateChange={handleSlateChange}
      onRefresh={refreshTournament}
    />
  );

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      sourceName={source.name}
      storageStatus={storageStatus}
      theme={theme}
      onToggleTheme={() => setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))}
    >
      {activeTab === 'dashboard' && (
        <DashboardPage
          tournament={tournament}
          summaries={summaries}
          sourceName={source.name}
          storageStatus={storageStatus}
          lastSuccessfulLoadAt={lastSuccessfulLoadAt}
          error={error}
          dataStatusPanel={dataStatusPanel}
          isTeamsLoading={isTeamsLoading}
          isLoading={isLoading}
          onResetTeams={handleResetTeams}
          onTabChange={setActiveTab}
          onTeamSelect={handleDashboardTeamSelect}
        />
      )}

      {activeTab === 'teams' && (
        <TeamsPage
          teams={teams}
          players={tournament?.players ?? []}
          summaries={summaries}
          selectedSource={selectedSource}
          editingTeam={editingTeam}
          expandedTeamId={expandedTeamId}
          tournamentStatus={tournament?.status ?? 'live'}
          isLoading={isLoading}
          dataStatusPanel={dataStatusPanel}
          calendarEvents={selectableCalendarEvents}
          selectedCalendarEventId={viewingEventId}
          selectedSlate={selectedSlate}
          storageStatus={storageStatus}
          calendarError={calendarError}
          isCalendarLoading={isCalendarLoading}
          exposureCount={slateExposures.length}
          outrightCount={outrightPositions.length}
          canImportToSelectedSlate={canImportToSelectedSlate}
          canEditSharedSlate={canEditSharedSlate}
          isAdminUnlocked={canEditSharedSlate}
          adminDisabledReason={adminDisabledReason}
          auditLogs={auditLogs}
          snapshots={snapshots}
          targetSlateLabel={targetSlateLabel}
          onRestoreSnapshot={handleRestoreSnapshot}
          onCalendarEventSelect={handleCalendarEventSelect}
          onCreateTeam={handleCreateTeam}
          onUpdateTeam={handleUpdateTeam}
          onCancelEdit={() => setEditingTeam(undefined)}
          onEditTeam={setEditingTeam}
          onExpandedTeamChange={setExpandedTeamId}
          onDeleteTeam={handleDeleteTeam}
          onAddGolfer={handleAddGolfer}
          onRemoveGolfer={handleRemoveGolfer}
          onAppendImportedTeams={handleAppendImportedTeams}
          onReplaceImportedTeams={handleReplaceImportedTeams}
        />
      )}

      {activeTab === 'players' && (
        <PlayersPage
          players={tournament?.players ?? []}
          summaries={summaries}
          tournamentStatus={tournament?.status ?? 'live'}
          slateExposures={slateExposures}
        />
      )}

      {activeTab === 'exposure' && (
        <ExposurePage
          players={tournament?.players ?? []}
          summaries={summaries}
          slateExposures={slateExposures}
          outrightPositions={outrightPositions}
        />
      )}
    </AppShell>
  );
}
