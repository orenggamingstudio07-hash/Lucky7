import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Sliders,
  Users,
  Dices,
  ArrowLeftRight,
  ShieldAlert,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAdminAuth } from '../auth/useAdminAuth';
import { adminApi } from '../api/adminApi';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/config', label: 'Game Config', icon: Sliders },
  { to: '/players', label: 'Players', icon: Users },
  { to: '/rounds', label: 'Game Rounds', icon: Dices },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
];

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, refreshToken, clearAuth } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      if (refreshToken) await adminApi.logout(refreshToken);
    } catch {
      // ignore
    } finally {
      clearAuth();
      navigate('/login');
    }
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
      isActive
        ? 'bg-crimson-700 text-gold-300 border border-gold-500/40 shadow'
        : 'text-zinc-300 hover:bg-obsidian-800 hover:text-gold-300'
    }`;

  return (
    <div className="min-h-screen bg-obsidian-950 text-zinc-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-800 bg-obsidian-900">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-zinc-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson-700 text-gold-300 border border-gold-500/40">
            <Dices className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-black tracking-wider text-gold-300">7 UP 7 DOWN</div>
            <div className="text-[11px] text-zinc-400">Admin Console</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-zinc-800 p-4 space-y-3">
          <div className="text-xs text-zinc-400">
            Signed in as <span className="font-semibold text-zinc-200">{user?.username}</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-950/40 py-2 text-xs font-bold text-red-300 hover:bg-red-900/40 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between border-b border-zinc-800 bg-obsidian-900 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Dices className="h-5 w-5 text-gold-400" />
          <span className="text-sm font-black tracking-wider text-gold-300">7 UP 7 DOWN ADMIN</span>
        </div>
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((o) => !o)}
          className="rounded-lg border border-zinc-700 p-2 text-zinc-200"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70" onClick={() => setMobileOpen(false)}>
          <div
            className="h-full w-64 bg-obsidian-900 p-4 flex flex-col justify-between border-r border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={linkClass}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-950/40 py-2.5 text-xs font-bold text-red-300"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64">
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
