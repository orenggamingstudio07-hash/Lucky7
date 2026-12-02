import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldCheck, Coins } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { playerApi } from '../api/endpoints';

export function ProfilePage() {
  const { user, refreshToken, clearAuth } = usePlayerStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await playerApi.logout(refreshToken);
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      clearAuth();
      navigate('/login');
    }
  };

  if (!user) return null;

  return (
    <main className="flex-1 min-h-0 flex flex-col justify-center px-3.5 pt-1 pb-3 overflow-hidden">
      <div className="gold-panel rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-lg border border-gold-500/40 bg-black/40 px-2.5 py-1 text-xs font-bold text-gold-300 hover:bg-crimson-800 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <span className="text-sm font-black text-gold-300">Player Profile</span>
          <span className="w-12" aria-hidden="true" />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 text-crimson-950 text-lg font-black">
            {user.username.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-black text-gold-300 truncate">{user.username}</h1>
            <p className="text-xs text-amber-100/75 truncate">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-black/35 p-3 border border-gold-500/25">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-amber-200/70">
              <Coins className="h-3.5 w-3.5 text-gold-400" />
              Coins
            </div>
            <div className="mt-1 text-lg font-black text-gold-300 tabular-nums">
              {user.coinBalance.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-black/35 p-3 border border-gold-500/25">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-amber-200/70">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Status
            </div>
            <div className="mt-1 text-sm font-bold text-emerald-300">
              {user.active ? 'Active' : 'Inactive'}
            </div>
            <div className="text-[10px] text-amber-100/60">
              {new Date(user.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/50 bg-red-950/60 py-2.5 text-sm font-bold text-red-200 hover:bg-red-900/60 transition"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </main>
  );
}
