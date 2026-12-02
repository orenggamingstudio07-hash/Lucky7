import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Volume2, VolumeX, LogOut, HelpCircle, History, X } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { playerApi } from '../api/endpoints';

export function Header() {
  const { user, soundEnabled, toggleSound, refreshToken, clearAuth } = usePlayerStore();
  const navigate = useNavigate();
  const [showRules, setShowRules] = useState(false);

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await playerApi.logout(refreshToken);
      }
    } catch {
      // Ignore logout API errors and clear local session
    } finally {
      clearAuth();
      navigate('/login');
    }
  };

  return (
    <>
      <header className="shrink-0 z-40 px-3.5 pt-2 pb-0.5">
        {user && (
          <div className="flex items-center justify-between mb-1">
            <div
              aria-label="Virtual coin balance"
              className="flex items-center gap-1.5"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 drop-shadow" aria-hidden="true">
                <ellipse cx="12" cy="16" rx="8" ry="3.5" fill="#D99414" />
                <ellipse cx="12" cy="13" rx="8" ry="3.5" fill="#F5B82E" stroke="#FFF3B0" strokeWidth="1" />
                <ellipse cx="12" cy="10" rx="8" ry="3.5" fill="#FFD54F" stroke="#FFF3B0" strokeWidth="1" />
              </svg>
              <span className="text-sm font-black text-white tabular-nums drop-shadow">
                {user.coinBalance.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-gold-500/40 bg-black/40 text-gold-300 hover:bg-crimson-800 transition"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                title="Logout"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-red-400/35 bg-black/40 text-red-300 hover:bg-red-900/60 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Ribbon Banner Row with Side Tails */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowRules(true)}
            aria-label="Game rules"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-gold-400 bg-gradient-to-b from-amber-900/80 to-crimson-950 text-gold-300 shadow-md hover:brightness-110 transition"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <Link to="/" className="relative flex-1 flex items-center justify-center">
            {/* Left Ribbon Tail */}
            <span
              aria-hidden="true"
              className="h-6 w-4 -mr-1.5 mt-2 bg-gradient-to-b from-[#b90c1a] to-[#5e040c] border-y border-gold-400/70 [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,35%_50%)]"
            />
            <div className="ribbon-banner relative z-10 w-full max-w-[235px] rounded-sm px-4 py-1 text-center">
              <span className="text-2xl font-black tracking-wider text-gold-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]">
                LUCKY 7
              </span>
            </div>
            {/* Right Ribbon Tail */}
            <span
              aria-hidden="true"
              className="h-6 w-4 -ml-1.5 mt-2 bg-gradient-to-b from-[#b90c1a] to-[#5e040c] border-y border-gold-400/70 [clip-path:polygon(0_0,100%_0,65%_50%,100%_100%,0_100%)]"
            />
          </Link>

          {user ? (
            <Link
              to="/history"
              aria-label="History"
              title="History"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-gold-400 bg-gradient-to-b from-amber-900/80 to-crimson-950 text-gold-300 shadow-md hover:brightness-110 transition"
            >
              <History className="h-4 w-4" />
            </Link>
          ) : (
            <span className="h-8 w-8 shrink-0" aria-hidden="true" />
          )}
        </div>
      </header>

      {/* Rules Modal */}
      {showRules && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game rules"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="gold-panel w-full max-w-[380px] rounded-2xl p-5 text-amber-50 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-gold-300">How to Play 7 Up Down</h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                aria-label="Close rules"
                className="rounded-lg p-1 text-amber-200 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-amber-100/90 leading-relaxed">
              <li><strong>2 TO 6 (LOW):</strong> Wins <strong>2x</strong> your bet when dice total is 2–6.</li>
              <li><strong>7 (LUCKY SEVEN):</strong> Wins <strong>3x</strong> your bet when dice total is 7.</li>
              <li><strong>8 TO 12 (HIGH):</strong> Wins <strong>2x</strong> your bet when dice total is 8–12.</li>
              <li className="text-amber-200/70 pt-1">Virtual coins only — for entertainment purposes.</li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
