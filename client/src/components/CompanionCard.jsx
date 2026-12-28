import { useState } from 'react';
import { Sprout, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STAGES = [
  {
    id: 1,
    short: '1. Seed',
    title: 'Little Focus Seedling',
    desc: 'Your focus seed has sprouted! Keep working to help it grow.',
  },
  {
    id: 2,
    short: '2. Sprout',
    title: 'Growing Focus Seedling',
    desc: 'Leaves are growing, your work discipline is taking root!',
  },
  {
    id: 3,
    short: '3. Flower',
    title: 'Blooming Focus Bush',
    desc: 'Flowers are blooming, your focus is blossoming!',
  },
  {
    id: 4,
    short: '4. Ancient Tree',
    title: 'Ancient Focus Tree',
    desc: 'You have reached the peak! Only a few levels away from a new cycle.',
  },
];

function PixelPlantSVG({ stage }) {
  return (
    <svg viewBox="0 0 16 16" className="w-14 h-14" style={{ imageRendering: 'pixelated' }}>
      {/* Saksı */}
      <rect x="5" y="12" width="6" height="3" fill="#b45309" />
      <rect x="4" y="11" width="8" height="1" fill="#d97706" />
      {/* Aşama 1+: Gövde ve İlk Filiz */}
      <rect x="7" y="9" width="2" height="1" fill="#22c55e" />
      {stage === 1 && (
        <>
          <rect x="6" y="8" width="2" height="1" fill="#4ade80" />
          <rect x="8" y="8" width="2" height="1" fill="#4ade80" />
        </>
      )}
      {/* Aşama 2+: Daha Uzun Gövde ve Yapraklar */}
      {stage >= 2 && (
        <>
          <rect x="7" y="6" width="2" height="4" fill="#16a34a" />
          <rect x="5" y="8" width="2" height="2" fill="#4ade80" />
          <rect x="9" y="8" width="2" height="2" fill="#4ade80" />
          <rect x="5" y="5" width="6" height="2" fill="#22c55e" />
        </>
      )}
      {/* Aşama 3+: Çiçek Tomurcukları */}
      {stage >= 3 && (
        <>
          <rect x="6" y="4" width="4" height="2" fill="#4ade80" />
          <rect x="5" y="4" width="1" height="1" fill="#f472b6" />
          <rect x="10" y="4" width="1" height="1" fill="#f472b6" />
          <rect x="7" y="3" width="2" height="1" fill="#fbbf24" />
        </>
      )}
      {/* Aşama 4: Kadim Taç ve Parıltı */}
      {stage >= 4 && (
        <>
          <rect x="3" y="5" width="2" height="2" fill="#15803d" />
          <rect x="11" y="5" width="2" height="2" fill="#15803d" />
          <rect x="6" y="2" width="4" height="1" fill="#38bdf8" />
          <rect x="4" y="2" width="1" height="1" fill="#fbbf24" />
          <rect x="11" y="2" width="1" height="1" fill="#fbbf24" />
        </>
      )}
    </svg>
  );
}

export default function CompanionCard() {
  const { user } = useAuth();
  const [mode, setMode] = useState('plant');

  const xpProgress = (user?.xp || 0) % 100;
  const stageIndex = Math.min(3, Math.floor(xpProgress / 25));
  const currentStage = STAGES[stageIndex];
  const levelBonus = (user?.level || 1) * 7;
  const streakBonus = Math.min((user?.streak || 0) * 3, 15);
  const basePower = levelBonus + streakBonus;

  return (
    <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 shadow-lg shrink-0">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <h2 className="text-[11px] font-mono font-bold tracking-wider text-slate-200 uppercase">
            Evolution & Companion
          </h2>
        </div>

        <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-[11px] font-mono">
          <button
            onClick={() => setMode('plant')}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-md transition cursor-pointer ${
              mode === 'plant'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sprout className="w-3 h-3" /> Plant
          </button>
          <button
            onClick={() => setMode('hero')}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-md transition cursor-pointer ${
              mode === 'hero'
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3 h-3" /> Character
          </button>
        </div>
      </div>

      <div className="bg-slate-950/90 border border-slate-800/80 rounded-xl p-3 flex items-center gap-3.5">
        <div className="relative w-[76px] h-[76px] rounded-lg bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center shrink-0">
          <span className="absolute top-1 left-1 text-[8px] font-mono px-1 py-0.5 rounded bg-slate-900/90 text-emerald-400 border border-emerald-500/30 leading-none">
            A{currentStage.id}
          </span>
          {mode === 'plant' ? (
            <PixelPlantSVG stage={currentStage.id} />
          ) : (
            <div className="text-center font-mono">
              <div className="text-lg font-bold text-indigo-400">
                LVL {user?.level || 1}
              </div>
              <div className="text-[10px] text-amber-400">+{basePower} Power</div>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-xs font-mono font-bold text-white truncate">
            {mode === 'plant' ? currentStage.title : `${user?.username} — Guardian`}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug line-clamp-2">
            {mode === 'plant'
              ? currentStage.desc
              : `Stable duel power +${basePower} (Lvl +${levelBonus}, Streak +${streakBonus}) + d100 die.`}
          </p>

          <div className="mt-2">
            <div className="flex items-center justify-between text-[10px] font-mono mb-1">
              <span className="text-slate-400">Evolution</span>
              <span className="text-emerald-400 font-semibold">{xpProgress}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-1.5 text-[10px] font-mono overflow-x-auto">
        <span className="text-slate-500 flex items-center gap-1 shrink-0">
          <Sparkles className="w-3 h-3 text-amber-400" /> Stage:
        </span>
        <div className="flex items-center gap-1">
          {STAGES.map((s) => (
            <span
              key={s.id}
              className={`px-1.5 py-0.5 rounded border whitespace-nowrap ${
                s.id === currentStage.id
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-semibold'
                  : 'bg-slate-950 border-slate-800 text-slate-500'
              }`}
            >
              {s.short}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}