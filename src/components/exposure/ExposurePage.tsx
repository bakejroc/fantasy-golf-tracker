import type { OutrightPosition, Player, TeamSummary } from '../../data/types';
import { getPlayerExposureRows } from '../../utils/exposure';
import { formatPoints, formatStatus, statusClassName } from '../../utils/formatting';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';

interface ExposurePageProps {
  players: Player[];
  summaries: TeamSummary[];
  outrightPositions: OutrightPosition[];
}

const formatMoney = (value: number): string =>
  new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(value);

export function ExposurePage({ players, summaries, outrightPositions }: ExposurePageProps) {
  const exposureRows = getPlayerExposureRows(players, summaries);

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card>
        <div className="border-b border-slate-200/70 p-5 dark:border-white/10">
          <h2 className="text-2xl font-black tracking-tight">Fantasy exposure</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Our ownership versus field average. Field exposure stays blank until a real source is connected.
          </p>
        </div>
        {exposureRows.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No fantasy exposure yet" message="Import or create teams and match players to generate exposure." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                <tr>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Player</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Our Exp</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Field Exp</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Leverage</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">DK Points</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Status</th>
                </tr>
              </thead>
              <tbody>
                {exposureRows.map((row) => (
                  <tr key={row.player.id} className="hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5">
                    <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                      <p className="font-black">{row.player.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{row.teamCount} team{row.teamCount === 1 ? '' : 's'}</p>
                    </td>
                    <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                      <Chip tone={row.ourExposure >= 50 ? 'warn' : 'good'}>{row.ourExposure}%</Chip>
                    </td>
                    <td className="border-b border-slate-100 px-4 py-3 text-slate-400 dark:border-white/10">{row.fieldExposure === undefined ? '' : `${row.fieldExposure}%`}</td>
                    <td className="border-b border-slate-100 px-4 py-3 text-slate-400 dark:border-white/10">{row.leverage === undefined ? '' : `${row.leverage > 0 ? '+' : ''}${row.leverage}%`}</td>
                    <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatPoints(row.dkPoints)}</td>
                    <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-black ${statusClassName(row.player.status)}`}>
                        {formatStatus(row.player.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-200/70 p-5 dark:border-white/10 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">Outright result book</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Import-ready shell for back stake, price taken, and net result if the player wins.
            </p>
          </div>
          <Chip tone="info">Import later</Chip>
        </div>
        {outrightPositions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Outright book not connected yet"
              message="The typed model is ready, but Phase 5 does not import betting positions or live prices."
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
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Net result</th>
                </tr>
              </thead>
              <tbody>
                {outrightPositions.map((position) => (
                  <tr key={`${position.playerName}-${position.priceTaken}`} className="hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5">
                    <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{position.playerName}</td>
                    <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">{formatMoney(position.backStake)}</td>
                    <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">{position.priceTaken}</td>
                    <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatMoney(position.netResult)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
