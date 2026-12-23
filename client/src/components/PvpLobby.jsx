import { useState, useEffect, useCallback } from 'react';
import {
  Swords,
  Users,
  Shield,
  Trophy,
  Dices,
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
      setError(err.response?.data?.error || 'Lobby failed.');
    } finally {
      setLoading(false);
    }
  }, [user?.lobbyCode]);

  useEffect(() => {
    setLobbyInput(user?.lobbyCode || '');
    fetchLobby();
  }, [user?.lobbyCode, fetchLobby]);

  // Lobi kodunu güncelle (PUT /api/users/profile)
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
      setError(err.response?.data?.error || 'Lobby code could not be updated.');
    } finally {
      setJoining(false);
    }
  };

  // Düello başlat (POST /api/game/duel)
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

      // Kullanıcı XP/Level verisini ve lobi sıralamasını senkronize et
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
      setError(err.response?.data?.error || 'Duel error.');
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
    const isUserWinner =
      winnerName === user?.username ||
      d.winnerId === user?.id ||
      d.won === true;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border-2 border-indigo-500/40 rounded-2xl p-6 shadow-2xl font-mono relative">
          <button
            type="button"
            onClick={() => setDuelResult(null)}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-center mb-5">
            <div
              className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3 border ${
                isUserWinner
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
              }`}
            >
              {isUserWinner ? (
                <Trophy className="w-6 h-6" />
              ) : (
                <Swords className="w-6 h-6" />
              )}
            </div>
            <h3 className="text-lg font-bold text-white">
              {isUserWinner ? 'You win!' : 'Duel Result'}
            </h3>
            {d.message && (
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                {d.message}
              </p>
            )}
          </div>

          {/* Zar ve Güç Karşılaştırması */}
          {(attackerStats || defenderStats) && (
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5">
                <div className="text-indigo-400 font-bold truncate">
                  {attackerStats?.username || user?.username} (You)
                </div>
                {attackerStats?.levelBonus !== undefined && (
                  <div className="flex justify-between text-slate-400">
                    <span>Level Bonus:</span>
                    <span className="text-white">+{attackerStats.levelBonus}</span>
                  </div>
                )}
                {attackerStats?.roll !== undefined && (
                  <div className="flex justify-between text-slate-400">
                    <span>Dice:</span>
                    <span className="text-amber-400 flex items-center gap-1">
                      <Dices className="w-3 h-3" /> {attackerStats.roll}
                    </span>
                  </div>
                )}
                {attackerStats?.totalPower !== undefined && (
                  <div className="flex justify-between pt-1.5 border-t border-slate-800 font-bold">
                    <span className="text-slate-300">Total:</span>
                    <span className="text-emerald-400">
                      {attackerStats.totalPower}
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5">
                <div className="text-rose-400 font-bold truncate">
                  {defenderStats?.username || duelResult.targetName}
                </div>
                {defenderStats?.levelBonus !== undefined && (
                  <div className="flex justify-between text-slate-400">
                    <span>Level Bonus:</span>
                    <span className="text-white">+{defenderStats.levelBonus}</span>
                  </div>
                )}
                {defenderStats?.roll !== undefined && (
                  <div className="flex justify-between text-slate-400">
                    <span>Dice:</span>
                    <span className="text-amber-400 flex items-center gap-1">
                      <Dices className="w-3 h-3" /> {defenderStats.roll}
                    </span>
                  </div>
                )}
                {defenderStats?.totalPower !== undefined && (
                  <div className="flex justify-between pt-1.5 border-t border-slate-800 font-bold">
                    <span className="text-slate-300">Total:</span>
                    <span className="text-rose-400">
                      {defenderStats.totalPower}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {winnerName && (
            <div className="mb-4 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>Winner: <strong>{winnerName}</strong></span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setDuelResult(null)}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
          >
            Return to Lobby
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Lobi Kodu Formu */}
      <form
        onSubmit={handleJoinLobby}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1">
          <Users className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={lobbyInput}
            onChange={(e) => setLobbyInput(e.target.value.toUpperCase())}
            placeholder="Create a lobby or enter a lobby code (Örn: MTH101)"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm font-mono uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={joining || !lobbyInput.trim()}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono font-bold text-xs sm:text-sm px-5 py-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <LogIn className="w-4 h-4" />
          <span>{joining ? 'Saving...' : 'Join Lobby'}</span>
        </button>

        {user?.lobbyCode && (
          <button
            type="button"
            onClick={fetchLobby}
            disabled={loading}
            title="Refresh Lobby"
            className="px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center justify-center transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </form>

      {/* Bilgi Şeridi */}
      <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <span className="flex items-center gap-1.5">
          <Dices className="w-3.5 h-3.5 text-indigo-400" />
          Duel Power = (Level × Bonus) + Dice
        </span>
        <span className="flex items-center gap-1.5 text-emerald-400">
          <Shield className="w-3.5 h-3.5" />
          Players with less than 20 XP are protected by a Shield
        </span>
      </div>

      {/* Hata Mesajı */}
      {error && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Lobi Sıralaması */}
      {!user?.lobbyCode ? (
        <div className="py-12 px-4 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-xl">
          <Swords className="w-8 h-8 text-slate-600 mx-auto mb-2.5" />
          <p className="font-mono text-xs text-slate-400">
            You haven't joined a lobby yet. Enter the same room code as your friends (e.g.,{' '}
            <strong className="text-indigo-400">MTH101</strong>) to join the PvP
            arenas!
          </p>
        </div>
      ) : loading && members.length === 0 ? (
        <div className="py-12 text-center font-mono text-xs text-slate-500">
          Lobby rankings are loading...
        </div>
      ) : members.length === 0 ? (
        <div className="py-12 text-center font-mono text-xs text-slate-500">
          No players found in this lobby.
        </div>
      ) : (
        <div className="space-y-2.5">
          {members.map((member, index) => {
            const isMe = member.id === user?.id;
            const isShielded = (member.xp || 0) < 20;
            const isDuelingThis = duelingId === member.id;

            return (
              <div
                key={member.id}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition ${
                  isMe
                    ? 'bg-indigo-950/30 border-indigo-500/40'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Sıra Rozeti */}
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                      index === 0
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {index === 0 ? <Crown className="w-4 h-4" /> : `#${index + 1}`}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-white truncate">
                        {member.username}
                      </span>
                      {isMe && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Level {member.level || 1} •{' '}
                      <span className="text-emerald-400 font-semibold">
                        {member.xp || 0} XP
                      </span>
                      {member.streak > 0 && ` • ${member.streak} Days in a Row`}
                    </div>
                  </div>
                </div>

                {/* Sağ Aksiyon */}
                <div className="shrink-0">
                  {isMe ? (
                    <span className="text-[11px] font-mono text-slate-500 px-2">
                      Lobby: {user.lobbyCode}
                    </span>
                  ) : isShielded ? (
                    <span
                      title="Players with less than 20 XP are protected by a Shield"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 font-mono text-[11px]"
                    >
                      <Shield className="w-3.5 h-3.5 text-emerald-400" />
                      Shield Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(duelingId)}
                      onClick={() => handleDuel(member)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-mono text-xs font-bold transition cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>{isDuelingThis ? 'Rolling Dice...' : 'Initiate Duel'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Duel Results Modal */}
      {renderDuelDetails()}
    </div>
  );
}
