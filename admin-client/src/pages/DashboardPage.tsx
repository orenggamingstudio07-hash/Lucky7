import { useQuery } from '@tanstack/react-query';
import {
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
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { adminApi } from '../api/adminApi';

const OPTION_COLORS = ['#f5b82e', '#ab1c2d', '#10b981'];
const WIN_LOSS_COLORS = ['#10b981', '#ef4444'];

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: adminApi.getDashboard,
  });

  if (isLoading || !data) {
    return <div className="text-sm text-zinc-400">Loading dashboard metrics...</div>;
  }

  const kpis = [
    { label: 'Total Players', value: data.totalPlayers.toLocaleString() },
    { label: 'Active Players', value: data.activePlayers.toLocaleString() },
    { label: 'Total Virtual Coins', value: data.totalVirtualCoinBalance.toLocaleString() },
    { label: 'Rounds Today', value: data.totalRoundsToday.toLocaleString() },
    { label: 'Stake Today', value: data.totalStakeToday.toLocaleString() },
    { label: 'Payout Today', value: data.totalPayoutToday.toLocaleString() },
    { label: 'Net Coin Movement', value: data.netVirtualCoinMovementToday.toLocaleString() },
    { label: 'Win / Loss Ratio', value: String(data.winLossRatio) },
  ];

  const winLossData = [
    { name: 'Wins', value: data.totalWins },
    { name: 'Losses', value: data.totalLosses },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gold-300">Operations Dashboard</h1>
        <p className="text-xs text-zinc-400 mt-1">Virtual-coin game metrics and 7-day trends (UTC)</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-4">
            <div className="text-xs font-medium text-zinc-400">{k.label}</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-extrabold text-gold-300 tabular-nums">
              {k.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Rounds Chart */}
        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h2 className="text-sm font-bold text-zinc-200 mb-4">Daily Rounds (Last 7 Days)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.dailyMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d232a" />
                <XAxis dataKey="date" stroke="#a1a1aa" fontSize={11} />
                <YAxis stroke="#a1a1aa" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#141115', borderColor: '#3f3f46' }} />
                <Line type="monotone" dataKey="rounds" stroke="#f5b82e" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stake vs Payout Chart */}
        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h2 className="text-sm font-bold text-zinc-200 mb-4">Stake vs Payout (Last 7 Days)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d232a" />
                <XAxis dataKey="date" stroke="#a1a1aa" fontSize={11} />
                <YAxis stroke="#a1a1aa" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#141115', borderColor: '#3f3f46' }} />
                <Legend />
                <Bar dataKey="totalStake" name="Stake" fill="#ab1c2d" radius={[4, 4, 0, 0]} />
                <Bar dataKey="totalPayout" name="Payout" fill="#f5b82e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Option Choice Distribution */}
        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h2 className="text-sm font-bold text-zinc-200 mb-4">Option Choice Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.optionDistribution}
                  dataKey="count"
                  nameKey="option"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {data.optionDistribution.map((_, idx) => (
                    <Cell key={idx} fill={OPTION_COLORS[idx % OPTION_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#141115', borderColor: '#3f3f46' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Win / Loss Distribution */}
        <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
          <h2 className="text-sm font-bold text-zinc-200 mb-4">Win / Loss Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={winLossData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {winLossData.map((_, idx) => (
                    <Cell key={idx} fill={WIN_LOSS_COLORS[idx % WIN_LOSS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#141115', borderColor: '#3f3f46' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
