import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { extractApiError } from '../api/client';
import { useAdminAuth } from '../auth/useAdminAuth';

export function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { setAuth } = useAdminAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await adminApi.login({ email, password });
      if (res.user.role !== 'ADMIN') {
        setError('Administrator privileges are required.');
        return;
      }
      setAuth(res.accessToken, res.refreshToken, res.user);
      navigate('/');
    } catch (err) {
      setError(extractApiError(err, 'Invalid administrator credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-obsidian-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-obsidian-900 p-7 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-crimson-700 text-gold-300 border border-gold-500/40">
            <Shield className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-black tracking-wide text-gold-300">7 UP 7 DOWN ADMIN</h1>
          <p className="mt-1 text-xs text-zinc-400">Authorized administrators only</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-red-500/40 bg-red-950/60 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-crimson-700 hover:bg-crimson-600 border border-gold-500/40 py-3 text-sm font-bold text-gold-300 transition disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In to Admin Console'}
          </button>
        </form>
      </div>
    </div>
  );
}
