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
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Üst Kahraman & XP Barı */}
        <HeroHeader />

        {/* Ana 2 Kolonlu Yerleşim */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Sol Kolon: Piksel Bitki + Pomodoro Sayacı */}
          <div className="lg:col-span-5 space-y-5">
            <CompanionCard />
            <Timer />
          </div>

          {/* Sağ Kolon: Sekmeli Panel */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl min-h-[540px]">
            {/* Sekme Başlıkları ve Tamamlanan Sayacı */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-800">
              <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition cursor-pointer ${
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
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition cursor-pointer ${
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
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition cursor-pointer ${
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
                <span className="text-xs font-mono text-slate-400">
                  Completed:{' '}
                  <strong className="text-emerald-400">
                    {taskStats.completed} / {taskStats.total}
                  </strong>
                </span>
              )}
            </div>

            {/* Aktif Sekme İçeriği */}
            {activeTab === 'tasks' && (
              <TaskBoard onStatsChange={handleTaskStats} />
            )}

            {activeTab === 'pvp' && <PvpLobby />}
          
            {activeTab === 'stats' && 
              <StatsPanel />
            }
          </div>
        </div>
      </div>
    </div>
  );
}
