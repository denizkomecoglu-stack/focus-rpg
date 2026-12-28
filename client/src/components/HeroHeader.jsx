import { useState } from 'react';
import { Swords, Flame, Users, Copy, Check, LogOut, Crown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function getHeroTitle(level) {
  if (level >= 5) return 'Ancient Sage';
  if (level >= 3) return 'Time Warden';
  if (level >= 2) return 'Focus Seeker';
  return 'Apprentice Focuser';
}

export default function HeroHeader() {
  const { user, logout } = useAuth();
  const [copied, setCopied] = useState(false);

  const level = user?.level || 1;
  const totalXp = user?.xp || 0;
  const currentLevelXp = totalXp % 100;
  const heroTitle = getHeroTitle(level);

  const handleCopyLobby = () => {
    if (!user?.lobbyCode) return;
    navigator.clipboard.writeText(user.lobbyCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

 return (
    <header className="bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 shadow-lg shrink-0">
      {/* Sol: Karakter */}
      <div className="flex items-center gap-3 min-w-fit">
        <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
          <Swords className="w-4 h-4" />
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-mono font-bold text-white leading-none">{user?.username}</h1>
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
              {heroTitle}
            </span>
          </div>
          <p className="text-[11px] font-mono text-slate-400 mt-0.5">
            Total {totalXp} XP Next Level: {100 - currentLevelXp} XP
          </p>
        </div>
      </div>

      {/* Orta: Kompakt XP Barı */}
      <div className="w-full lg:flex-1 lg:max-w-lg bg-slate-950/80 border border-slate-800/80 rounded-lg px-3.5 py-2">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold text-[10px whitespace-nowrap shrink-0">
              <Crown className="w-3 h-3" /> LVL {level}
            </span>
            <span className="text-slate-400 hidden sm:inline">
              Every 25 xp your plant evolves and your battle power increases.
            </span>
          </div>
          <span className="text-emerald-400 font-semibold whitespace-nowrap shrink-0">
            {currentLevelXp} / 100 XP
          </span>
        </div>

        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${currentLevelXp}%` }}
          />
        </div>
      </div>

      {/* Sağ: Seri, Lobi ve Çıkış */}
      <div className="flex items-center gap-2 w-full lg:w-auto justify-between lg:justify-end shrink-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs whitespace-nowrap">
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>{user?.streak || 0} Days</span>
        </div>

        <button
          onClick={handleCopyLobby}
          disabled={!user?.lobbyCode}
          title="Copy Lobby Code"
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-indigo-500/50 text-slate-200 font-mono text-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-default whitespace-nowrap"
        >
          <Users className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="font-semibold">
            {user?.lobbyCode || 'No Room'}
          </span>
          {user?.lobbyCode && (
            copied
              ? <Check className="w-3 h-3 text-emerald-400" />
              : <Copy className="w-3 h-3 text-slate-400" />
          )}
        </button>

        <button
          onClick={logout}
          title="Logout"
          className="p-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-rose-500/50 hover:text-rose-400 text-slate-400 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}