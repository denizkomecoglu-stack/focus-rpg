import { useState, useCallback } from 'react';
import { ClipboardList, Swords, BarChart3 } from 'lucide-react';
import HeroHeader from '../components/HeroHeader';
import CompanionCard from '../components/CompanionCard';
import Timer from '../components/Timer';
import TaskBoard from '../components/TaskBoard';
import StatsPanel from '../components/StatsPanel';
import PvpLobby from '../components/PvpLobby';


export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('tasks');
  const [taskStats, setTaskStats] = useState({ completed: 0, total: 0 });

  const handleTaskStats = useCallback((stats) => {
    setTaskStats(stats);
  }, []);

  return (
    <div className="min-h-screen lg:h-dvh lg:overflow-hidden bg-slate-950 text-slate-100 p-3 flex flex-col">
      <div className="w-full max-w-[1440px] mx-auto flex-1 flex flex-col gap-3 min-h-0">
        {/* Üst Kahraman & XP Barı */}
        <HeroHeader />

        {/* Tek Ekran 2 Kolonlu Bento Yerleşim */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
          {/* Sol Kolon: Piksel Bitki + Esnek Odak Sayacı */}
          <div className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-y-auto custom-scroll">
            <CompanionCard />
            <Timer />
          </div>

          {/* Sağ Kolon: Sabit Sekme Barı + İç Kaydırmalı İçerik */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-lg flex flex-col min-h-[420px] lg:min-h-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-1 flex-wrap font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    activeTab === 'tasks'
                      ? 'bg-indigo-600 text-white font-semibold shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Task Board</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('pvp')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    activeTab === 'pvp'
                      ? 'bg-indigo-600 text-white font-semibold shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>PvP Arena & Lobby</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('stats')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    activeTab === 'stats'
                      ? 'bg-indigo-600 text-white font-semibold shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Statistics</span>
                </button>
              </div>

              {activeTab === 'tasks' && (
                <span className="text-[11px] font-mono text-slate-400">
                  Completed:{' '}
                  <strong className="text-emerald-400">
                    {taskStats.completed} / {taskStats.total}
                  </strong>
                </span>
              )}
            </div>

            <div className="flex-1 min-h-0">
              {activeTab === 'tasks' && (
                <TaskBoard onStatsChange={handleTaskStats} />
              )}
              {activeTab === 'pvp' && <PvpLobby />}
              {activeTab === 'stats' && <StatsPanel />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}