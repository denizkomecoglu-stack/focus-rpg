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
    <header className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-xl">
      {/* Sol: Avatar ve Karakter Bilgisi */}
      <div className="flex items-center gap-3.5 min-w-fit">
        <div className="w-12 h-12 rounded-xl bg-indigo-600/20 border-2 border-indigo-500/50 flex items-center justify-center text-indigo-400 shrink-0">
          <Swords className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-mono font-bold text-white">
              {user?.username}
            </h1>
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
              {heroTitle}
            </span>
          </div>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            Character Class: Level {level} Guardian • Total {totalXp} XP
          </p>
        </div>
      </div>

      {/* Orta: Level ve XP Barı */}
      <div className="w-full lg:flex-1 lg:max-w-md bg-slate-950/80 border border-slate-800/80 rounded-xl px-4 py-2.5">
        <div className="flex items-center justify-between text-xs font-mono mb-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">
              <Crown className="w-3 h-3" /> LVL {level}
            </span>
            <span className="text-slate-300 hidden sm:inline">{heroTitle}</span>
          </div>
          <span className="text-emerald-400 font-semibold">
            {currentLevelXp} / 100 XP
          </span>
        </div>

        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${currentLevelXp}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mt-1.5">
          <span>Level {level}</span>
          <span>Every 25xp your avatar levels up!</span>
          <span>Next: Lvl {level + 1}</span>
        </div>
      </div>

      {/* Sağ: Seri, Lobi Kodu ve Çıkış */}
      <div className="flex items-center gap-2.5 w-full lg:w-auto justify-between lg:justify-end">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs">
          <Flame className="w-4 h-4 shrink-0" />
          <span>{user?.streak || 0} Daily Streak</span>
        </div>

        <button
          onClick={handleCopyLobby}
          disabled={!user?.lobbyCode}
          title="Copy lobby code"
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/50 text-slate-200 font-mono text-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-default"
        >
          <Users className="w-4 h-4 text-indigo-400 shrink-0" />
          <div className="text-left leading-tight">
            <span className="block text-[10px] text-slate-500">Lobby</span>
            <span className="font-semibold">
              {user?.lobbyCode || 'No Room'}
            </span>
          </div>
          {user?.lobbyCode && (
            copied
              ? <Check className="w-3.5 h-3.5 text-emerald-400 ml-1" />
              : <Copy className="w-3.5 h-3.5 text-slate-400 ml-1" />
          )}
        </button>

        <button
          onClick={logout}
          title="Çıkış Yap"
          className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-500/50 hover:text-rose-400 text-slate-400 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
