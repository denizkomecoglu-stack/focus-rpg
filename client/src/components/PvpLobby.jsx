import { useState, useEffect, useCallback } from 'react';
import {
  Swords,
  Users,
  Shield,
  Trophy,
  Dices,
  Flame,
  RefreshCw,
  LogIn,
  AlertCircle,
  Crown,
  X,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PvpLobby() {
  const { user, setUser } = useAuth();
  const [lobbyInput, setLobbyInput] = useState(user?.lobbyCode || '');
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState(false);
  const [duelingId, setDuelingId] = useState(null);
  const [error, setError] = useState('');
  const [duelResult, setDuelResult] = useState(null);

  const fetchLobby = useCallback(async () => {
    if (!user?.lobbyCode) {
      setMembers([]);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await api.get('/game/lobby');
      const list = Array.isArray(res.data)
        ? res.data
        : res.data.members || res.data.users || res.data.players || res.data.lobby || [];
      setMembers(list);
    } catch (err) {
      setError(err.response?.data?.error || "Lobby players couldn't be loaded.");
    } finally {
      setLoading(false);
    }
  }, [user?.lobbyCode]);

  useEffect(() => {
    setLobbyInput(user?.lobbyCode || '');
    fetchLobby();
  }, [user?.lobbyCode, fetchLobby]);

  const handleJoinLobby = async (e) => {
    e.preventDefault();
    const code = lobbyInput.trim().toUpperCase();
    if (!code) return;

    setJoining(true);
    setError('');
    try {
      const res = await api.put('/users/profile', { lobbyCode: code });
      const updated = res.data.user || res.data;
      setUser((prev) => ({ ...prev, ...updated, lobbyCode: code }));
    } catch (err) {
      setError(err.response?.data?.error || "Lobby code couldn't be updated.");
    } finally {
      setJoining(false);
    }
  };

  const handleDuel = async (targetMember) => {
    if (duelingId) return;
    setDuelingId(targetMember.id);
    setError('');

    try {
      const res = await api.post('/game/duel', {
        targetUserId: targetMember.id,
      });

      setDuelResult({
        targetName: targetMember.username,
        data: res.data,
      });

      try {
        const profileRes = await api.get('/users/profile');
        setUser(profileRes.data.user || profileRes.data);
      } catch {
        if (res.data?.attacker) {
          setUser((prev) => ({ ...prev, ...res.data.attacker }));
        }
      }

      await fetchLobby();
    } catch (err) {
      setError(err.response?.data?.error || "Duel couldn't be started.");
    } finally {
      setDuelingId(null);
    }
  };

  const renderDuelDetails = () => {
    if (!duelResult) return null;
    const d = duelResult.data || {};
    const details = d.details || d;
    const attackerStats = details.attacker || d.attacker;
    const defenderStats = details.defender || d.defender;

    const winnerName =
      typeof d.winner === 'string'
        ? d.winner
        : d.winner?.username || d.winnerName || '';
    const isUserWinner = d.attackerWon === true || winnerName === user?.username;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border-2 border-indigo-500/40 rounded-2xl p-5 shadow-2xl font-mono relative">
          <button
            type="button"
            onClick={() => setDuelResult(null)}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-center mb-4">
            <div
              className={`inline-flex items-center justify-center w-11 h-11 rounded-xl mb-2.5 border ${
                isUserWinner
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
              }`}
            >
              {isUserWinner ? <Trophy className="w-5 h-5" /> : <Swords className="w-5 h-5" />}
            </div>
            <h3 className="text-base font-bold text-white">
              {isUserWinner
                ? d.isUpset
                  ? 'Suprise Win!'
                  : 'You Won the Duel!'
                : 'Duel Result'}
            </h3>
            {d.message && (
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {d.message}
              </p>
            )}
          </div>

          {(attackerStats || defenderStats) && (
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                { stats: attackerStats, label: `${attackerStats?.username || user?.username} (You)`, accent: 'text-indigo-400', totalColor: 'text-emerald-400' },
                { stats: defenderStats, label: defenderStats?.username || duelResult.targetName, accent: 'text-rose-400', totalColor: 'text-rose-400' },
              ].map((side, i) => (
                <div
                  key={i}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5"
                >
                  <div className={`${side.accent} font-bold truncate`}>
                    {side.label}
                  </div>
                  {side.stats?.levelBonus !== undefined && (
                    <div className="flex justify-between text-slate-400">
                      <span>Level:</span>
                      <span className="text-white">+{side.stats.levelBonus}</span>
                    </div>
                  )}
                  {side.stats?.streakBonus !== undefined && (
                    <div className="flex justify-between text-slate-400">
                      <span>Streak:</span>
                      <span className="text-amber-400 flex items-center gap-1">
                        <Flame className="w-3 h-3" /> +{side.stats.streakBonus}
                      </span>
                    </div>
                  )}
                  {side.stats?.roll !== undefined && (
                    <div className="flex justify-between text-slate-400">
                      <span>Die Roll (d100):</span>
                      <span className="text-cyan-400 flex items-center gap-1">
                        <Dices className="w-3 h-3" /> {side.stats.roll}
                      </span>
                    </div>
                  )}
                  {side.stats?.totalPower !== undefined && (
                    <div className="flex justify-between pt-1.5 border-t border-slate-800 font-bold">
                      <span className="text-slate-300">Total:</span>
                      <span className={side.totalColor}>{side.stats.totalPower}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {winnerName && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Winner: <strong>{winnerName}</strong>
                {d.xpTransfer !== undefined && ` (${d.xpTransfer} XP)`}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setDuelResult(null)}
            className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
          >
            Return Arena
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Sabit Üst Lobi Barı */}
      <form onSubmit={handleJoinLobby} className="flex flex-col sm:flex-row gap-2 shrink-0">
        <div className="relative flex-1">
          <Users className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={lobbyInput}
            onChange={(e) => setLobbyInput(e.target.value.toUpperCase())}
            placeholder="Enter lobby Code (Ex: TAYFA101)"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-9 pr-3 text-xs font-mono uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={joining || !lobbyInput.trim()}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono font-bold text-xs px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{joining ? 'Saving...' : 'Join Lobby'}</span>
        </button>

        {user?.lobbyCode && (
          <button
            type="button"
            onClick={fetchLobby}
            disabled={loading}
            title="Refresh Lobby"
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center justify-center transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </form>

      <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-400 shrink-0">
        <span className="flex items-center gap-1.5">
          <Dices className="w-3.5 h-3.5 text-indigo-400" />
          Power = (Lvl × 7) + (Streak × 3, max 15) + Die Roll (1–100)
        </span>
        <span className="flex items-center gap-1.5 text-emerald-400">
          <Shield className="w-3.5 h-3.5" />
          20 XP Shield • 5 min Wait
        </span>
      </div>

      {error && (
        <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-300 text-[11px] font-mono flex items-center gap-2 shrink-0">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Kendi İçinde Kayan Lobi Listesi */}
      <div className="flex-1 overflow-y-auto custom-scroll pr-1 min-h-0">
        {!user?.lobbyCode ? (
          <div className="py-10 px-4 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-xl">
            <Swords className="w-7 h-7 text-slate-600 mx-auto mb-2" />
            <p className="font-mono text-xs text-slate-400">
              Enter the same lobby code (e.g., <strong className="text-indigo-400">TAYFA101</strong>) to join the PvP arena.
            </p>
          </div>
        ) : loading && members.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs text-slate-500">
            Lobby ranking is loading...
          </div>
        ) : members.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs text-slate-500">
            No players found in this lobby.
          </div>
        ) : (
          <div className="space-y-2">
            {members.map((member, index) => {
              const isMe = member.id === user?.id;
              const isShielded = (member.xp || 0) < 20;
              const isDuelingThis = duelingId === member.id;

              return (
                <div
                  key={member.id}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg border transition ${
                    isMe
                      ? 'bg-indigo-950/30 border-indigo-500/40'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-md flex items-center justify-center font-mono text-[11px] font-bold shrink-0 ${
                        index === 0
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {index === 0 ? <Crown className="w-3.5 h-3.5" /> : `#${index + 1}`}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-white truncate">
                          {member.username}
                        </span>
                        {isMe && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Lvl {member.level || 1} •{' '}
                        <span className="text-emerald-400 font-semibold">
                          {member.xp || 0} XP
                        </span>
                        {member.streak > 0 && (
                          <span className="text-amber-400">
                            {' '}• {member.streak}D (+{Math.min(member.streak * 3, 15)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isMe ? (
                      <span className="text-[10px] font-mono text-slate-500 px-1.5">
                        {user.lobbyCode}
                      </span>
                    ) : isShielded ? (
                      <span
                        title="You can't duel this player yet. They have a 20 XP shield."
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-400 font-mono text-[10px]"
                      >
                        <Shield className="w-3 h-3 text-emerald-400" />
                        Shield
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(duelingId)}
                        onClick={() => handleDuel(member)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-mono text-[11px] font-bold transition cursor-pointer"
                      >
                        <Swords className="w-3 h-3" />
                        <span>{isDuelingThis ? 'Rolling...' : 'Duel'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {renderDuelDetails()}
    </div>
  );
}