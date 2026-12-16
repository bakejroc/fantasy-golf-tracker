import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  const [focusPlayer, setFocusPlayer] = useState<string>();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [activeTab]);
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
  const [calendarAttempt, setCalendarAttempt] = useState(0);
  const [calendarError, setCalendarError] = useState<string>();
  const [lastSuccessfulLoadAt, setLastSuccessfulLoadAt] = useState<string>();
  const [slatesReady, setSlatesReady] = useState(false);
  const isLoadingSlateTeams = useRef(false);
  const hasUserSelectedSlate = useRef(false);
  const writeVersion = useRef(0);
  const saving = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [backgroundWarning, setBackgroundWarning] = useState<string>();
  const activeSlate = useRef(selectedSlateId);
  const safetyRequest = useRef(0);
  useLayoutEffect(() => {
    activeSlate.current = selectedSlateId;
    safetyRequest.current++;
    setEditingTeam(undefined);
    setExpandedTeamId(undefined);
    setTeams([]);
    setSlateExposures([]);
    setOutrightPositions([]);
    setAuditLogs([]);
    setSnapshots([]);
    return () => {
      activeSlate.current = '';
      safetyRequest.current++;
    };
  }, [selectedSlateId]);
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
  const canEditSharedSlate = slatesReady && !isSaving && !isTeamsLoading && !isLoadingSlateTeams.current && (
    !storageStatus.isShared || (
      sharedRole === 'editor' && selectedSource === 'espn' && canImportToSelectedSlate && !sharedLoadFailed
    )
  );
  const adminDisabledReason = isSaving ? 'Saving changes. Please wait.' : sharedLoadFailed
    ? 'Shared storage is unavailable. Reload before editing.'
    : storageStatus.isShared && selectedSource !== 'espn' ? 'Switch to ESPN to edit shared lineups.'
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
        setTournament(current => current?.id === selectedCalendarEvent.sourceEventId
          ? current : tournamentFromCalendarEvent(selectedCalendarEvent, new Date().toISOString()));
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
    if (isLoading || selectedSource !== 'espn' || tournament?.status === 'complete') return;
    const refreshVisible = () => {
      if (!document.hidden && navigator.onLine) void refreshTournament();
    };
    const timer = window.setInterval(refreshVisible, tournament?.status === 'live' || error ? 60000 : 300000);
    document.addEventListener('visibilitychange', refreshVisible);
    window.addEventListener('online', refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
      window.removeEventListener('online', refreshVisible);
    };
  }, [selectedSource, selectedCalendarEvent, tournament, isLoading, error]);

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
          // During a break keep the operator's selected slate, including next season's opener.
          const saved = events.find(event => event.sourceEventId === currentEventId);
          if (saved && !events.some(event => event.status === 'current')) return saved.sourceEventId;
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
  }, [selectedSource, source, calendarAttempt]);

  useEffect(() => {
    let isActive = true;
    const repository = initialRepository;

    setTeamRepository(repository);
    setStorageStatus(repository.status);
    setIsTeamsLoading(true);

    repository.listSlates().then((options) => {
      if (!isActive) return;
      setSlateOptions(options);
      setSelectedSlateId(getPreferredSlateId(options));
      setSlatesReady(true);
    }).catch(() => {
      if (!isActive) return;
      setSharedLoadFailed(true);
      setStorageStatus({ ...repository.status, error: 'Could not load slates. Reload before editing.' });
      setIsTeamsLoading(false);
    });

    return () => {
      isActive = false;
    };
  }, [initialRepository]);

  useEffect(() => {
    if (!slatesReady) return;

    let isActive = true;
    isLoadingSlateTeams.current = true;
    const version = writeVersion.current;
    setIsTeamsLoading(true);

    Promise.all([teamRepository.loadTeams(selectedSlateId), teamRepository.loadSlateExtras(selectedSlateId)])
      .then(([loadedTeams, extras]) => {
        if (!isActive) return;
        if (version !== writeVersion.current) return;
        setSharedLoadFailed(false);
        setStorageStatus(teamRepository.status);
        setTeams(loadedTeams);
        setSlateExposures(extras.exposures);
        setOutrightPositions(extras.outrightPositions);
      })
      .catch(async (caughtError) => {
        if (!isActive || version !== writeVersion.current) return;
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
  }, [slatesReady, selectedSlateId, teamRepository]);

  const refreshSafetyRecords = async () => {
    if (activeSlate.current !== selectedSlateId) return;
    const request = ++safetyRequest.current;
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
      if (request !== safetyRequest.current) return;
      setAuditLogs(nextAuditLogs);
      setSnapshots(nextSnapshots);
    } catch (caughtError) {
      if (request !== safetyRequest.current) return;
      const message = caughtError instanceof Error ? caughtError.message : 'Could not load audit/snapshot data.';
      setStorageStatus((currentStatus) => ({ ...currentStatus, error: message }));
    }
  };

  useEffect(() => {
    if (!slatesReady) return;
    void refreshSafetyRecords();
  }, [slatesReady, selectedSlateId, storageStatus.isShared, teamRepository]);

  useEffect(() => {
    if (!slatesReady || !tournament || selectedCalendarEventId || selectedSource !== 'espn' || !storageStatus.isShared || sharedRole !== 'editor') return;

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
  }, [slatesReady, selectedCalendarEventId, selectedSource, storageStatus.isShared, teamRepository, tournament, sharedRole]);

  useEffect(() => {
    if (!slatesReady || !selectedCalendarEvent || selectedSource !== 'espn' || !storageStatus.isShared || sharedRole !== 'editor') return;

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
  }, [slatesReady, selectedCalendarEvent, selectedSource, storageStatus.isShared, teamRepository, sharedRole]);

  // Don't score a saved slate against another tournament while switching.
  const fieldMismatch = storageStatus.isShared && selectedSource === 'espn' && Boolean(
    (selectedSlate?.sourceEventId && tournament && tournament.id !== selectedSlate.sourceEventId)
    || (viewingEventId && viewingEventId !== selectedSlate?.sourceEventId),
  );
  const summaries = useMemo<TeamSummary[]>(() => {
    if (!tournament || fieldMismatch) return [];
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
  }, [selectedSource, teams, tournament, fieldMismatch]);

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

  const applyUserTeamChange = (nextTeams: FantasyTeam[]) => {
    writeVersion.current++;
    setTeams(nextTeams);
  };

  // Bind persistence and audit to the original slate, even if the user navigates away.
  const saveChange = async (
    input: Pick<SlateAuditInput, 'action' | 'source' | 'message'>,
    nextTeams: FantasyTeam[],
    extras?: SlateExtras,
    snapshotId?: string,
  ): Promise<boolean> => {
    const isCurrent = () => activeSlate.current === selectedSlateId;
    const origin = selectedSlate?.label ?? selectedSlateId;
    if (saving.current || !isCurrent() || !canEditSharedSlate) return false;
    saving.current = true;
    setIsSaving(true);
    try {
      if (input.action === 'workbook_replace' && storageStatus.isShared) {
        await teamRepository.createSlateSnapshot(`Before workbook replace for ${targetSlateLabel}`, selectedSlateId);
      }
      if (snapshotId !== undefined) {
        const restored = await teamRepository.restoreSlateSnapshot(snapshotId, selectedSlateId);
        nextTeams = restored.teams;
        extras = restored.extras;
      } else {
        await teamRepository.saveTeams(nextTeams, selectedSlateId, extras);
      }
      if (isCurrent()) {
        applyUserTeamChange(nextTeams);
        setStorageStatus(teamRepository.status);
        if (extras) {
          setSlateExposures(extras.exposures);
          setOutrightPositions(extras.outrightPositions);
        }
        if (input.action === 'workbook_replace' || input.action === 'snapshot_restore') {
          setEditingTeam(undefined);
          setExpandedTeamId(nextTeams[0]?.id);
        }
      }
      if (storageStatus.isShared) {
        try {
          await teamRepository.recordAuditLog({
            ...input, teams: nextTeams, extras: extras ?? getSlateExtras(slateExposures, outrightPositions),
          }, selectedSlateId);
        } catch {
          if (isCurrent()) {
            setStorageStatus({ ...teamRepository.status, error: 'Changes saved, but the audit log could not be updated.' });
          } else {
            setBackgroundWarning(`Changes to ${origin} were saved, but the audit log could not be updated.`);
          }
        }
        void refreshSafetyRecords();
      }
      return true;
    } catch {
      if (isCurrent()) {
        if (storageStatus.isShared) setSharedLoadFailed(true);
        setStorageStatus({ ...teamRepository.status, error: 'Save could not be confirmed. Reload the slate before retrying.' });
        void refreshSafetyRecords();
      } else {
        setBackgroundWarning(`Save could not be confirmed for ${origin}. Reopen that slate to verify its lineups.`);
      }
      return false;
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  };

  const handleCreateTeam = (name: string, manager: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const nextTeam = createTeam(name, manager);
    const nextTeams = [...teams, nextTeam];
    void saveChange({
      action: 'manual_team_create',
      source: 'manual',
      message: `Created ${nextTeam.name}.`,
    }, nextTeams);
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
    void saveChange({
      action: 'manual_team_update',
      source: 'manual',
      message: `Updated ${name.trim()}.`,
    }, nextTeams).then((saved) => {
      if (!saved || activeSlate.current !== selectedSlateId) return;
      setEditingTeam(undefined);
    });
  };

  const handleDeleteTeam = (teamId: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const deletedTeam = teams.find((team) => team.id === teamId);
    const nextTeams = teams.filter((team) => team.id !== teamId);
    void saveChange({
      action: 'manual_team_delete',
      source: 'manual',
      message: `Deleted ${deletedTeam?.name ?? 'a team'}.`,
    }, nextTeams).then((saved) => {
      if (!saved || activeSlate.current !== selectedSlateId) return;
      if (editingTeam?.id === teamId) setEditingTeam(undefined);
    });
  };

  const handleAddGolfer = (teamId: string, playerId: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const selected = teams.find(team => team.id === teamId);
    if (!selected || selected.golferIds.length >= 6 ||
        matchTeamRoster(selected, tournament?.players ?? []).some(match => match.player?.id === playerId)) return;
    const nextTeams = teams.map((team) =>
        team.id === teamId
          ? { ...team, golferIds: [...team.golferIds, playerId], updatedAt: new Date().toISOString() }
          : team,
      );
    void saveChange({
      action: 'golfer_add',
      source: 'manual',
      message: 'Added a golfer to a manual team.',
    }, nextTeams);
  };

  const handleRemoveGolfer = (teamId: string, playerId: string) => {
    if (!canEditSharedSlate) {
      denySharedWrite();
      return;
    }
    const nextTeams = teams.map((team) =>
        team.id === teamId ? { ...team, golferIds: team.golferIds.filter((id) => id !== playerId), updatedAt: new Date().toISOString() } : team,
      );
    void saveChange({
      action: 'golfer_remove',
      source: 'manual',
      message: 'Removed a golfer from a manual team.',
    }, nextTeams);
  };

  const importTeams = (importedTeams: FantasyTeam[], extras: SlateExtras, replace: boolean) => {
    if (!canEditSharedSlate || !canImportToSelectedSlate) {
      denySharedWrite();
      return Promise.resolve(false);
    }
    const hasSheet2 = extras.exposures.length > 0 || extras.outrightPositions.length > 0;
    return saveChange({
      action: replace ? 'workbook_replace' : 'workbook_append',
      source: 'workbook',
      message: replace
        ? `Replaced ${targetSlateLabel} with ${importedTeams.length} lineups.`
        : `Appended ${importedTeams.length} lineups to ${targetSlateLabel}.`,
    }, replace ? importedTeams : [...teams, ...importedTeams], hasSheet2 ? extras : undefined);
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
    setFocusPlayer(undefined);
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
    setFocusPlayer(undefined);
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

    await saveChange({
      action: 'snapshot_restore',
      source: 'snapshot',
      message: `Restored a snapshot for ${targetSlateLabel}.`,
    }, teams, undefined, snapshotId);
  };

  const targetSlateLabel = storageStatus.isShared ? getTournamentCalendarLabel(selectedCalendarEvent) : 'this browser’s local slate';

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
      onTabChange={tab => { setFocusPlayer(undefined); setActiveTab(tab); }}
      sourceName={source.name}
      storageStatus={storageStatus}
      theme={theme}
      onToggleTheme={() => setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))}
    >
      {selectedSource === 'espn' && selectableCalendarEvents.length > 0 && (
        <div className="mb-4 flex min-w-0 items-center justify-between gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-3">
            <span className="hidden text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-300 sm:block">Tournament</span>
            <select className="min-w-0 max-w-full flex-1 truncate rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold dark:border-white/10 dark:bg-slate-900 sm:max-w-md" aria-label="Tournament" value={viewingEventId ?? ''} onChange={event => handleCalendarEventSelect(event.target.value)}>
              {!selectedCalendarEvent && <option value="" disabled>Choose tournament</option>}
              {(['current','upcoming','past'] as const).map(status => {
                const options = selectableCalendarEvents.filter(e => e.status === status);
                if (status === 'past') options.reverse();
                return options.length > 0 && <optgroup key={status} label={{current:'This week',upcoming:'Upcoming',past:'Past events'}[status]}>
                  {options.map(e => <option key={e.sourceEventId} value={e.sourceEventId}>{getTournamentCalendarLabel(e)}</option>)}
                </optgroup>;
              })}
            </select>
          </label>
          {activeTab !== 'dashboard' && <button className="segment" disabled={isLoading} onClick={() => void refreshTournament()}>{isLoading ? 'Updating…' : 'Refresh'}</button>}
        </div>
      )}
      {activeTab !== 'dashboard' && (error || storageStatus.error) && <p role="alert" className="mb-4 rounded-lg bg-amber-100 p-3 text-sm text-amber-950">{storageStatus.error || 'Scores may be out of date. Refresh to try again.'}</p>}
      {calendarError && <p role="alert" className="mb-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-950">
        The tournament calendar is unavailable. <button className="font-bold underline" onClick={()=>setCalendarAttempt(n=>n+1)}>Retry calendar</button>
      </p>}
      {backgroundWarning && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
          {backgroundWarning}
          <button type="button" className="font-bold underline" onClick={() => setBackgroundWarning(undefined)}>Dismiss</button>
        </div>
      )}
      {activeTab === 'dashboard' && (
        <DashboardPage
          key={tournament?.id}
          onRefresh={refreshTournament}
          readOnly={sharedRole === 'viewer'}
          onPlayerSelect={id => { setFocusPlayer(id); setActiveTab('players'); }}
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
          onTabChange={tab => { setFocusPlayer(undefined); setActiveTab(tab); }}
          onTeamSelect={handleDashboardTeamSelect}
        />
      )}

      {activeTab === 'teams' && (
        <TeamsPage
          readOnly={sharedRole === 'viewer'}
          teams={fieldMismatch ? [] : teams}
          players={fieldMismatch ? [] : tournament?.players ?? []}
          summaries={summaries}
          selectedSource={selectedSource}
          editingTeam={editingTeam}
          expandedTeamId={expandedTeamId}
          tournamentStatus={tournament?.status ?? 'live'}
          isLoading={isLoading && !tournament}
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
          onAppendImportedTeams={(lineups, extras) => importTeams(lineups, extras, false)}
          onReplaceImportedTeams={(lineups, extras) => importTeams(lineups, extras, true)}
        />
      )}

      {activeTab === 'players' && (
        <PlayersPage
          key={tournament?.id}
          initialPlayerId={focusPlayer}
          players={fieldMismatch ? [] : tournament?.players ?? []}
          summaries={summaries}
          tournamentStatus={tournament?.status ?? 'live'}
          slateExposures={slateExposures}
        />
      )}

      {activeTab === 'exposure' && (
        <ExposurePage
          readOnly={sharedRole === 'viewer'}
          players={fieldMismatch ? [] : tournament?.players ?? []}
          summaries={summaries}
          slateExposures={slateExposures}
          outrightPositions={outrightPositions}
        />
      )}
    </AppShell>
  );
}
