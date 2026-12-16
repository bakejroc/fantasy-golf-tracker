import { useState } from 'react';
import type { OutrightPosition, Player, SlateExposure, TeamSummary } from '../../data/types';
import { getPlayerExposureRows } from '../../utils/exposure';
import { formatPoints, formatStatus, statusClassName } from '../../utils/formatting';
import { normalizePlayerName } from '../../utils/playerMatching';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';

interface ExposurePageProps {
  readOnly?: boolean;
  players: Player[];
  summaries: TeamSummary[];
  slateExposures: SlateExposure[];
  outrightPositions: OutrightPosition[];
}

const formatMoney = (value: number): string =>
  new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(value);

const formatPercent = (value?: number): string => (value === undefined ? '-' : `${value}%`);

export function ExposurePage({ readOnly, players, summaries, slateExposures, outrightPositions }: ExposurePageProps) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('ourExposure');
  const matches = (name: string) => normalizePlayerName(name).includes(normalizePlayerName(query));
  const exposureRows = getPlayerExposureRows(players, summaries, slateExposures)
    .filter(row => matches(row.player.name));
  if (sort === 'leverage') exposureRows.sort((a,b) => Math.abs(b.leverage ?? 0) - Math.abs(a.leverage ?? 0));
  if (sort === 'points') exposureRows.sort((a,b) => b.dkPoints - a.dkPoints);
  if (sort === 'teams') exposureRows.sort((a,b) => b.teamCount - a.teamCount);
  const matchedExposureKeys = new Set(players.flatMap((player) => [player.id, normalizePlayerName(player.name)]));
  const unmatchedImportedExposures = slateExposures.filter((exposure) => matches(exposure.playerName) && !matchedExposureKeys.has(exposure.playerKey));
  const totalStaked = outrightPositions.reduce((total, position) => total + position.backStake, 0);
  const bestResult = outrightPositions.length > 0 ? Math.max(...outrightPositions.map((position) => position.netResult)) : 0;
  const worstBackedResult = outrightPositions.length > 0 ? Math.min(...outrightPositions.map((position) => position.netResult)) : 0;

  return (
    <div className="grid gap-5">
      <Card>
        <div className="border-b border-slate-200/70 p-5 dark:border-white/10">
          <h2 className="text-2xl font-black tracking-tight">Fantasy exposure</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {slateExposures.length ? 'Sheet 2 percentages take priority. Team counts reflect the saved lineups.' : 'Ownership is calculated from your lineups. Field comparison requires Sheet 2.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <input type="search" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-transparent p-2 text-sm" aria-label="Search exposure" placeholder="Find golfer" value={query} onChange={e=>setQuery(e.target.value)}/>
            <select className="rounded-xl border border-slate-300 bg-white p-2 text-sm dark:bg-slate-900" aria-label="Order exposure" value={sort} onChange={e=>setSort(e.target.value)}>
              <option value="ourExposure">Ownership</option><option value="teams">Lineup count</option>
              <option value="leverage">Largest gap</option><option value="points">DK points</option>
            </select>
          </div>
        </div>
        {exposureRows.length === 0 && unmatchedImportedExposures.length === 0 ? (
          <div className="p-5">
            <EmptyState title={query ? "No players match" : "No exposure yet"} message={query ? "Try another name." : "Ownership appears when lineups match the field or you import Sheet 2."} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ownership-table w-full min-w-[680px] border-separate border-spacing-0 text-left text-sm">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                <tr>
                  <th className="border-b border-slate-200/70 px-3 py-3 dark:border-white/10">Player</th>
                  <th className="border-b border-slate-200/70 px-3 py-3 dark:border-white/10">Our Exp</th>
                  <th className="border-b border-slate-200/70 px-3 py-3 dark:border-white/10">Field Exp</th>
                  <th className="border-b border-slate-200/70 px-3 py-3 dark:border-white/10">Gap</th>
                  <th className="border-b border-slate-200/70 px-3 py-3 dark:border-white/10">Wave</th>
                  <th className="border-b border-slate-200/70 px-3 py-3 dark:border-white/10">DK Points</th>
                  <th className="sticky right-0 border-b border-slate-200/70 bg-slate-50/95 px-3 py-3 dark:border-white/10 dark:bg-slate-900">Status</th>
                </tr>
              </thead>
              <tbody>
                {exposureRows.map((row) => (
                  <tr key={row.player.id} className="hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5">
                    <td className="border-b border-slate-100 px-3 py-3 dark:border-white/10">
                      <p className="font-black">{row.player.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{row.teamCount} team{row.teamCount === 1 ? '' : 's'}</p>
                    </td>
                    <td className="border-b border-slate-100 px-3 py-3 dark:border-white/10">
                      <Chip tone={row.ourExposure >= 50 ? 'warn' : 'good'}>{row.ourExposure}%</Chip>
                    </td>
                    <td className="border-b border-slate-100 px-3 py-3 text-slate-400 dark:border-white/10">{formatPercent(row.fieldExposure)}</td>
                    <td className="border-b border-slate-100 px-3 py-3 text-slate-400 dark:border-white/10"><span className={row.leverage && row.leverage > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'}>{row.leverage === undefined ? '—' : (row.leverage > 0 ? '+' : '') + formatPoints(row.leverage) + ' pp'}</span></td>
                    <td className="border-b border-slate-100 px-3 py-3 text-slate-400 dark:border-white/10">{row.wave ?? '-'}</td>
                    <td className="border-b border-slate-100 px-3 py-3 font-black dark:border-white/10">{formatPoints(row.dkPoints)}</td>
                    <td className="sticky right-0 border-b border-slate-100 bg-white/95 px-3 py-3 dark:border-white/10 dark:bg-slate-900">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-black ${statusClassName(row.player.status)}`}>
                        {formatStatus(row.player.status)}
                      </span>
                    </td>
                  </tr>
                ))}
                {unmatchedImportedExposures.map((exposure) => (
                  <tr key={exposure.playerKey} className="hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5">
                    <td className="border-b border-slate-100 px-3 py-3 dark:border-white/10">
                      <p className="font-black">{exposure.playerName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Imported exposure only</p>
                    </td>
                    <td className="border-b border-slate-100 px-3 py-3 dark:border-white/10">
                      <Chip tone={(exposure.ourExposure ?? 0) >= 50 ? 'warn' : 'good'}>{formatPercent(exposure.ourExposure)}</Chip>
                    </td>
                    <td className="border-b border-slate-100 px-3 py-3 text-slate-400 dark:border-white/10">{formatPercent(exposure.fieldExposure)}</td>
                    <td className="border-b border-slate-100 px-3 py-3 text-slate-400 dark:border-white/10">{exposure.overUnder === undefined ? '—' : formatPoints(exposure.overUnder) + ' pp'}</td>
                    <td className="border-b border-slate-100 px-3 py-3 text-slate-400 dark:border-white/10">{exposure.wave ?? '-'}</td>
                    <td className="border-b border-slate-100 px-3 py-3 font-black dark:border-white/10">-</td>
                    <td className="sticky right-0 border-b border-slate-100 bg-white/95 px-3 py-3 text-slate-400 dark:border-white/10 dark:bg-slate-900">-</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {!readOnly && <Card>
        <div className="flex flex-col gap-3 border-b border-slate-200/70 p-5 dark:border-white/10 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">Outright result book</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Net result includes the stakes on all other players.
            </p>
          </div>
          <Chip tone="info">Sheet 2</Chip>
        </div>
        {outrightPositions.length > 0 && (
          <div className="grid gap-3 border-b border-slate-200/70 p-5 dark:border-white/10 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Total staked</p>
              <p className="mt-1 text-2xl font-black">{formatMoney(totalStaked)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Best / worst backed</p>
              <p className="mt-1 text-2xl font-black">
                {formatMoney(bestResult)} / {formatMoney(worstBackedResult)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Unbacked winner: {formatMoney(-totalStaked)}</p>
            </div>
          </div>
        )}
        {outrightPositions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No outright bets imported"
              message="Upload a workbook with stake rows on Sheet 2 to populate the slate outright book."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                <tr>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Player</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Back stake</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Price taken</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Gross return</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Net if wins</th>
                </tr>
              </thead>
              <tbody>
                {outrightPositions.map((position) => (
                  <tr key={`${position.playerName}-${position.priceTaken}`} className="hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5">
                    <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{position.playerName}</td>
                    <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">{formatMoney(position.backStake)}</td>
                    <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">{position.priceTaken}</td>
                    <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatMoney(position.grossReturn)}</td>
                    <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatMoney(position.netResult)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>}
    </div>
  );
}
