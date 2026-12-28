import { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  Flame,
  Trophy,
  Zap,
  Calendar,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatDate(dateString) {
  if (!dateString) return 'No date';
  try {
    return new Date(dateString).toLocaleString('eu-US', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

export default function StatsPanel() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalSessions: 0, recentSessions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/game/stats');
      const sessions = Array.isArray(res.data?.recentSessions)
        ? res.data.recentSessions
        : Array.isArray(res.data?.sessions)
        ? res.data.sessions
        : [];

      setStats({
        totalSessions: res.data?.totalSessions ?? sessions.length,
        recentSessions: sessions,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Stats could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const totalMinutes = stats.recentSessions.reduce(
    (sum, s) => sum + (Number(s.duration) || 25),
    0
  );
  const maxDuration = Math.max(
    25,
    ...stats.recentSessions.map((s) => Number(s.duration) || 25)
  );

  return (
    <div className="space-y-5">
      {/* Üst Özet Kartları */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1.5">
            <span>Pomodoro</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {stats.totalSessions}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            Completed Sessions
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1.5">
            <span>Recent Duration</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {totalMinutes} <span className="text-xs text-slate-400">min</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            Total of Last 10 Sessions
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1.5">
            <span>Daily Streak</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400">
            {user?.streak || 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Active Streak</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1.5">
            <span>Total XP</span>
            <Trophy className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">
            {user?.xp || 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            Level {user?.level || 1}
          </div>
        </div>
      </div>

      {/* Hata Mesajı */}
      {error && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Son 10 Oturum Başlığı ve Yenileme */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-400" />
          Recent Work Sessions
        </h3>
        <button
          type="button"
          onClick={fetchStats}
          disabled={loading}
          className="text-xs font-mono text-slate-400 hover:text-white flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* İçerik */}
      {loading ? (
        <div className="py-12 text-center font-mono text-xs text-slate-500">
          Session history is loading...
        </div>
      ) : stats.recentSessions.length === 0 ? (
        <div className="py-12 px-4 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-xl">
          <Clock className="w-8 h-8 text-slate-600 mx-auto mb-2.5" />
          <p className="font-mono text-xs text-slate-400">
            No completed focus sessions yet. Finish your first session from the counter on the left!
          </p>
        </div>
      ) : (
        <>
          {/* Mini Bar Grafiği */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="flex items-end gap-2 h-24">
              {[...stats.recentSessions].reverse().map((session, i) => {
                const dur = Number(session.duration) || 25;
                const heightPct = Math.max(20, Math.round((dur / maxDuration) * 100));
                return (
                  <div
                    key={session.id || i}
                    title={`${dur} dk • ${formatDate(session.completedAt || session.createdAt)}`}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <div
                      className="w-full max-w-[32px] rounded-t-md bg-gradient-to-t from-indigo-600 to-cyan-400 transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[10px] font-mono text-slate-500">
                      {dur}d
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Oturum Listesi */}
          <ul className="space-y-2">
            {stats.recentSessions.map((session, idx) => (
              <li
                key={session.id || idx}
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-slate-100 font-semibold">
                      Focus Session ({session.duration || 25} Dk)
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      {formatDate(session.completedAt || session.createdAt)}
                    </div>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold shrink-0">
                  +{session.xpEarned || 50} XP
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

