import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';
import { downloadCsvText } from '../utils/csv';
import { useToast } from '../components/ToastContext';
import { ConfirmModal } from '../components/ConfirmModal';

const PIE_COLORS = ['#34d399', '#f87171'];

export function ProfitReportsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['adminReportsOverview'],
    queryFn: adminApi.getReportsOverview,
  });

  const { data: marginConfig } = useQuery({
    queryKey: ['platformMargin'],
    queryFn: adminApi.getPlatformMargin,
  });

  const [marginInput, setMarginInput] = useState('15.00');
  const [confirmMarginOpen, setConfirmMarginOpen] = useState(false);

  useEffect(() => {
    const configured = marginConfig?.platformMarginPercent ?? data?.configuredMarginPercent;
    if (configured !== undefined && configured !== null) {
      setMarginInput(Number(configured).toFixed(2));
    }
  }, [marginConfig, data?.configuredMarginPercent]);

  const marginMutation = useMutation({
    mutationFn: () => adminApi.updatePlatformMargin({ platformMarginPercent: Number(marginInput) }),
    onSuccess: () => {
      setConfirmMarginOpen(false);
      toast.success('Platform margin updated. Applies to future rounds only.');
      queryClient.invalidateQueries({ queryKey: ['adminReportsOverview'] });
      queryClient.invalidateQueries({ queryKey: ['platformMargin'] });
      queryClient.invalidateQueries({ queryKey: ['gameConfig'] });
    },
    onError: (err) => {
      setConfirmMarginOpen(false);
      toast.error(extractApiError(err, 'Failed to update platform margin.'));
    },
  });

  const handleExportBets = async () => {
    try {
      const csv = await adminApi.exportBetsCsv({});
      downloadCsvText('profit-report-bets.csv', csv);
      toast.success('Bets CSV exported.');
    } catch (err) {
      toast.error(extractApiError(err, 'Export failed.'));
    }
  };

  if (isLoading) return <p className="text-sm text-zinc-400">Loading profit &amp; reports...</p>;
  if (isError || !data) return <p className="text-sm text-red-300">{extractApiError(error, 'Failed to load reports.')}</p>;

  const parsedMargin = Number(marginInput);
  const isMarginValid = Number.isFinite(parsedMargin) && parsedMargin >= 1 && parsedMargin <= 95;
  const effectiveMargin = Number.isFinite(parsedMargin) ? parsedMargin : 15;
  const previewRtp = 100 - effectiveMargin;
  const lowMult = Number(marginConfig?.lowMultiplier ?? 2);
  const sevenMult = Number(marginConfig?.sevenMultiplier ?? 3);
  const highMult = Number(marginConfig?.highMultiplier ?? 2);
  const calcWinProb = (mult) => {
    if (!Number.isFinite(mult) || mult <= 0) return 0;
    return Math.min(100, Math.max(0, previewRtp / mult));
  };
  const lowWinProb = calcWinProb(lowMult);
  const sevenWinProb = calcWinProb(sevenMult);
  const highWinProb = calcWinProb(highMult);

  const winLossData = [
    { name: 'Wins', value: data.totalWins },
    { name: 'Losses', value: data.totalLosses },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gold-300">Profit &amp; Reports</h1>
          <p className="text-xs text-zinc-400">
            Actual platform net (Total Stakes &minus; Total Payouts). Profit targets are reporting-only and never alter dice odds.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportBets}
          className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-crimson-800/70 px-4 py-2 text-xs font-bold text-gold-300"
        >
          <Download className="h-4 w-4" />
          Export Bets CSV
        </button>
      </div>

      {(data.belowDailyTarget || data.belowMonthlyTarget) && (
        <div role="alert" className="flex items-center gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-950/50 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            {data.belowDailyTarget && `Today's platform net (${data.actualPlatformNetToday.toLocaleString()}) is below the daily target (${data.dailyTarget.toLocaleString()}). `}
            {data.belowMonthlyTarget && `Monthly platform net (${data.monthlyPlatformNet.toLocaleString()}) is below the monthly target (${data.monthlyTarget.toLocaleString()}).`}
          </span>
        </div>
      )}

      {/* 10 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Players', value: data.totalPlayers.toLocaleString() },
          { label: 'Active Players Today', value: data.activePlayersToday.toLocaleString() },
          { label: 'Bets Today', value: data.betsToday.toLocaleString() },
          { label: 'Wagered Today', value: data.totalWageredToday.toLocaleString() },
          { label: 'Payout Today', value: data.totalPayoutToday.toLocaleString() },
          { label: 'Platform Net Today', value: data.actualPlatformNetToday.toLocaleString(), signed: data.actualPlatformNetToday },
          { label: 'Weekly Platform Net', value: data.weeklyPlatformNet.toLocaleString(), signed: data.weeklyPlatformNet },
          { label: 'Monthly Platform Net', value: data.monthlyPlatformNet.toLocaleString(), signed: data.monthlyPlatformNet },
          { label: 'Overall Win Rate', value: `${data.overallWinRate}%` },
          { label: 'Average Stake', value: data.averageStakeAmount.toLocaleString() },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-400">{k.label}</div>
            <div
              className={`mt-1.5 text-xl font-black tabular-nums ${
                k.signed === undefined ? 'text-gold-300' : k.signed >= 0 ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {k.signed !== undefined && k.signed > 0 ? '+' : ''}
              {k.value}
            </div>
          </div>
        ))}
      </div>

      {/* Platform Profit Margin / House Edge */}
      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-black text-gold-300">Platform Profit Margin / House Edge</h2>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                Applies to future rounds only
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Adjusts win &amp; lose probabilities from configured payouts (RTP / Payout). Payout multipliers remain fixed as set in Game Configuration.
            </p>
          </div>
          {marginConfig && (
            <div className="text-[11px] text-zinc-400">
              Config v{marginConfig.configVersion}
              {marginConfig.updatedBy ? ` • Updated by ${marginConfig.updatedBy}` : ''}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Configuration & Live Preview */}
          <div className="rounded-xl border border-zinc-800/90 bg-obsidian-950 p-4 space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-xs space-y-1">
                <span className="text-zinc-400 block font-semibold">Platform Margin (%)</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={95}
                    step="0.01"
                    value={marginInput}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setMarginInput(e.target.value)}
                    className="w-28 rounded-xl border border-zinc-700 bg-obsidian-900 px-3 py-2 text-sm font-bold text-white tabular-nums"
                  />
                  <span className="text-xs font-bold text-zinc-400">%</span>
                </div>
              </label>

              <div className="rounded-xl border border-zinc-800 bg-obsidian-900 px-3.5 py-2 text-xs">
                <span className="text-zinc-400 block">Player RTP</span>
                <span className="text-sm font-black text-emerald-300 tabular-nums">{previewRtp.toFixed(2)}%</span>
              </div>

              <button
                type="button"
                disabled={!isMarginValid || marginMutation.isPending}
                onClick={() => setConfirmMarginOpen(true)}
                className="rounded-xl bg-gold-500 px-4 py-2 text-xs font-black text-crimson-950 hover:bg-gold-400 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Apply
              </button>
            </div>

            {!isMarginValid && (
              <p className="text-xs text-red-400">
                Allowed range is 1.00% to 95.00% (Default: 15.00%).
              </p>
            )}

            <div className="overflow-hidden rounded-xl border border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-obsidian-900 text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="px-3 py-2 font-bold">Option</th>
                    <th className="px-3 py-2 font-bold">Payout</th>
                    <th className="px-3 py-2 font-bold text-right">Win Probability</th>
                    <th className="px-3 py-2 font-bold text-right">Lose Probability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 text-zinc-200">
                  <tr>
                    <td className="px-3 py-2 font-bold text-gold-300">2 TO 6</td>
                    <td className="px-3 py-2 font-black tabular-nums">{lowMult.toFixed(2)}x</td>
                    <td className="px-3 py-2 text-right font-bold text-emerald-300 tabular-nums">{lowWinProb.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right font-bold text-red-400 tabular-nums">{(100 - lowWinProb).toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-bold text-gold-300">7</td>
                    <td className="px-3 py-2 font-black tabular-nums">{sevenMult.toFixed(2)}x</td>
                    <td className="px-3 py-2 text-right font-bold text-emerald-300 tabular-nums">{sevenWinProb.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right font-bold text-red-400 tabular-nums">{(100 - sevenWinProb).toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-bold text-gold-300">8 TO 12</td>
                    <td className="px-3 py-2 font-black tabular-nums">{highMult.toFixed(2)}x</td>
                    <td className="px-3 py-2 text-right font-bold text-emerald-300 tabular-nums">{highWinProb.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right font-bold text-red-400 tabular-nums">{(100 - highWinProb).toFixed(2)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Real-Time Reporting (Today) */}
          <div className="rounded-xl border border-zinc-800/90 bg-obsidian-950 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">Real-Time Today Reporting</h3>
              <span className="text-[11px] text-zinc-400">
                Configured Margin: <strong className="text-gold-300">{Number(data.configuredMarginPercent ?? 15).toFixed(2)}%</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-zinc-800 bg-obsidian-900 p-3">
                <p className="text-zinc-400">Today Total Wagered</p>
                <p className="text-sm font-black text-white tabular-nums mt-0.5">{Number(data.totalWageredToday ?? 0).toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-obsidian-900 p-3">
                <p className="text-zinc-400">Today Total Payout</p>
                <p className="text-sm font-black text-white tabular-nums mt-0.5">{Number(data.totalPayoutToday ?? 0).toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-obsidian-900 p-3">
                <p className="text-zinc-400">Actual Platform Net</p>
                <p className={`text-sm font-black tabular-nums mt-0.5 ${(data.actualPlatformNetToday ?? 0) >= 0 ? 'text-emerald-300' : 'text-red-400'}`}>
                  {(data.actualPlatformNetToday ?? 0) >= 0 ? '+' : ''}{Number(data.actualPlatformNetToday ?? 0).toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-obsidian-900 p-3">
                <p className="text-zinc-400">Actual Platform Margin %</p>
                <p className="text-sm font-black text-gold-300 tabular-nums mt-0.5">{Number(data.actualPlatformMarginPercent ?? 0).toFixed(2)}%</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-obsidian-900 p-3">
                <p className="text-zinc-400">Actual RTP %</p>
                <p className="text-sm font-black text-zinc-200 tabular-nums mt-0.5">{Number(data.actualRtpPercent ?? 0).toFixed(2)}%</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-obsidian-900 p-3">
                <p className="text-zinc-400">Expected Profit</p>
                <p className="text-sm font-black text-emerald-300 tabular-nums mt-0.5">{Number(data.expectedProfitToday ?? 0).toLocaleString()}</p>
              </div>
              <div className="col-span-2 sm:col-span-3 rounded-xl border border-zinc-800 bg-obsidian-900 p-3 flex items-center justify-between">
                <span className="text-zinc-400">Difference (Actual Net − Expected Profit)</span>
                <span className={`text-sm font-black tabular-nums ${Number(data.profitDifferenceToday ?? 0) >= 0 ? 'text-emerald-300' : 'text-red-400'}`}>
                  {Number(data.profitDifferenceToday ?? 0) >= 0 ? '+' : ''}{Number(data.profitDifferenceToday ?? 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h3 className="text-sm font-black text-gold-300 mb-3">Daily Wagered vs Payout (14 Days)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#a1a1aa" fontSize={10} />
                <YAxis stroke="#a1a1aa" fontSize={10} />
                <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', fontSize: 12 }} />
                <Bar dataKey="wagered" name="Wagered" fill="#f5b82e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="payout" name="Payout" fill="#f87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h3 className="text-sm font-black text-gold-300 mb-3">Daily Platform Net (14 Days)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#a1a1aa" fontSize={10} />
                <YAxis stroke="#a1a1aa" fontSize={10} />
                <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', fontSize: 12 }} />
                <Line type="monotone" dataKey="platformNet" name="Platform Net" stroke="#34d399" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h3 className="text-sm font-black text-gold-300 mb-3">Bets by Option (LOW / SEVEN / HIGH)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.optionDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="option" stroke="#a1a1aa" fontSize={11} />
                <YAxis stroke="#a1a1aa" fontSize={11} />
                <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', fontSize: 12 }} />
                <Bar dataKey="count" fill="#f5b82e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h3 className="text-sm font-black text-gold-300 mb-3">Win vs Loss Distribution</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={winLossData} dataKey="value" nameKey="name" outerRadius={80} label>
                  {winLossData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top 10 Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[
          { title: 'Top 10 Highest Wagered', list: data.topWageredPlayers, metric: (p) => p.totalWagered.toLocaleString() },
          { title: 'Top 10 Highest Payout', list: data.topPayoutPlayers, metric: (p) => p.totalPayout.toLocaleString() },
          {
            title: 'Top 10 Player Profit / Loss',
            list: data.topPnlPlayers,
            metric: (p) => `${p.playerPnl >= 0 ? '+' : ''}${p.playerPnl.toLocaleString()}`,
          },
        ].map((box) => (
          <div key={box.title} className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-3">
            <h3 className="text-sm font-black text-gold-300">{box.title}</h3>
            {box.list.length === 0 ? (
              <p className="text-xs text-zinc-500">No player activity yet.</p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {box.list.map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl bg-obsidian-950 px-3 py-2 border border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => navigate(`/players/${p.id}`)}
                      className="font-semibold text-white hover:text-gold-300 truncate"
                    >
                      {idx + 1}. {p.username}
                    </button>
                    <span className="font-black text-gold-300 tabular-nums">{box.metric(p)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <ConfirmModal
        open={confirmMarginOpen}
        title="Confirm Global Platform Margin Update"
        description={`Set Platform Margin to ${effectiveMargin.toFixed(2)}% (Player RTP ${previewRtp.toFixed(2)}% | Win probs: LOW ${lowWinProb.toFixed(2)}%, SEVEN ${sevenWinProb.toFixed(2)}%, HIGH ${highWinProb.toFixed(2)}%)? Payout multipliers stay unchanged. Applies to future rounds only.`}
        confirmLabel="Apply Margin"
        loading={marginMutation.isPending}
        onCancel={() => setConfirmMarginOpen(false)}
        onConfirm={() => marginMutation.mutate()}
      />
    </div>
  );
}
