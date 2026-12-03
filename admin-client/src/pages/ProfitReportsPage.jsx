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

  const [dailyTarget, setDailyTarget] = useState(0);
  const [monthlyTarget, setMonthlyTarget] = useState(0);
  const [confirmTargetOpen, setConfirmTargetOpen] = useState(false);

  useEffect(() => {
    if (data) {
      setDailyTarget(data.dailyTarget ?? 0);
      setMonthlyTarget(data.monthlyTarget ?? 0);
    }
  }, [data]);

  const targetMutation = useMutation({
    mutationFn: () => adminApi.updateProfitTarget({ dailyTarget: Number(dailyTarget), monthlyTarget: Number(monthlyTarget) }),
    onSuccess: () => {
      setConfirmTargetOpen(false);
      toast.success('Profit targets updated (analytics only).');
      queryClient.invalidateQueries({ queryKey: ['adminReportsOverview'] });
    },
    onError: (err) => {
      setConfirmTargetOpen(false);
      toast.error(extractApiError(err, 'Failed to update profit target.'));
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

  const dailyProgress = data.dailyTarget > 0 ? Math.max(0, Math.min(100, Math.round((data.actualPlatformNetToday / data.dailyTarget) * 100))) : 0;
  const monthlyProgress = data.monthlyTarget > 0 ? Math.max(0, Math.min(100, Math.round((data.monthlyPlatformNet / data.monthlyTarget) * 100))) : 0;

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

      {/* Profit Target (Analytics Only) */}
      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-gold-300">Profit Target (Reporting Only)</h2>
            <p className="text-xs text-zinc-400">Tracks actual platform net against daily/monthly goals without influencing game results.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Daily Progress ({data.actualPlatformNetToday.toLocaleString()} / {data.dailyTarget.toLocaleString()})</span>
              <span className="font-bold text-gold-300">{dailyProgress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-obsidian-950 overflow-hidden border border-zinc-800">
              <div className="h-full bg-gold-400 transition-all" style={{ width: `${dailyProgress}%` }} />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Monthly Progress ({data.monthlyPlatformNet.toLocaleString()} / {data.monthlyTarget.toLocaleString()})</span>
              <span className="font-bold text-emerald-300">{monthlyProgress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-obsidian-950 overflow-hidden border border-zinc-800">
              <div className="h-full bg-emerald-400 transition-all" style={{ width: `${monthlyProgress}%` }} />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3 pt-1">
          <label className="text-xs space-y-1">
            <span className="text-zinc-400 block">Daily Target</span>
            <input type="number" min={0} value={dailyTarget} onChange={(e) => setDailyTarget(Number(e.target.value))} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
          </label>
          <label className="text-xs space-y-1">
            <span className="text-zinc-400 block">Monthly Target</span>
            <input type="number" min={0} value={monthlyTarget} onChange={(e) => setMonthlyTarget(Number(e.target.value))} className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-xs text-white" />
          </label>
          <button
            type="button"
            onClick={() => setConfirmTargetOpen(true)}
            className="rounded-xl bg-gold-500 px-4 py-2 text-xs font-black text-crimson-950 hover:bg-gold-400"
          >
            Save Profit Target
          </button>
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
        open={confirmTargetOpen}
        title="Confirm Profit Target Update"
        description={`Update daily target to ${Number(dailyTarget).toLocaleString()} and monthly target to ${Number(monthlyTarget).toLocaleString()}?`}
        confirmLabel="Save Targets"
        loading={targetMutation.isPending}
        onCancel={() => setConfirmTargetOpen(false)}
        onConfirm={() => targetMutation.mutate()}
      />
    </div>
  );
}
