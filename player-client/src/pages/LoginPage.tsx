import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dices, Eye, EyeOff, Phone, Lock } from 'lucide-react';
import { playerApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { usePlayerStore } from '../store/usePlayerStore';

export function LoginPage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const setAuth = usePlayerStore((s) => s.setAuth);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^[0-9]{10}$/.test(phoneNumber)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setLoading(true);
    try {
      const res = await playerApi.login({ phoneNumber, password });
      setAuth(res.accessToken, res.refreshToken, res.user);
      navigate('/');
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#140204] flex justify-center">
      <div className="mobile-shell bg-royal-crimson flex items-center justify-center px-4 py-6">
        <div className="gold-panel w-full rounded-3xl p-6">
          <div className="mb-5 text-center">
            <div className="mx-auto mb-2.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 text-crimson-950 shadow-gold">
              <Dices className="h-8 w-8" />
            </div>
            <div className="ribbon-banner mx-auto mb-2 max-w-[200px] rounded-sm px-4 py-1">
              <h1 className="text-xl font-black tracking-wider text-gold-300 drop-shadow">LUCKY 7</h1>
            </div>
            <p className="text-xs text-amber-100/75">Sign in with your 10-digit phone number</p>
          </div>

          {error && (
            <div role="alert" className="mb-4 rounded-xl border border-red-400/50 bg-red-950/75 px-3.5 py-2.5 text-xs font-medium text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-phone" className="block text-xs font-semibold uppercase tracking-wider text-gold-300/90">
                  Phone Number
                </label>
                <span className="text-[11px] font-semibold text-amber-200/60 tabular-nums">
                  {phoneNumber.length}/10
                </span>
              </div>
              <div className="relative mt-1.5">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-400/70" />
                <input
                  id="login-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  pattern="[0-9]{10}"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit phone number"
                  className="w-full rounded-xl border border-gold-500/40 bg-black/45 pl-10 pr-4 py-3 text-sm text-white placeholder:text-amber-200/35 tabular-nums focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wider text-gold-300/90">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-400/70" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-gold-500/40 bg-black/45 pl-10 pr-10 py-3 text-sm text-white placeholder:text-amber-200/35 focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-200/60 hover:text-gold-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 py-3.5 text-sm font-black uppercase tracking-wider text-crimson-950 shadow-gold hover:brightness-105 disabled:opacity-60 transition"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-amber-100/75">
            New player?{' '}
            <Link to="/register" className="font-bold text-gold-300 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
