import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Clock,
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
  Zap,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const MODES = {
  focus: {
    id: 'focus',
    label: '25 Min',
    sub: '(+50 XP)',
    badge: 'Focus Mode (+50 XP)',
    seconds: 25 * 60,
    durationPayload: 25,
    rewardsXp: true,
  },
  break: {
    id: 'break',
    label: '5 Min',
    sub: '(Break)',
    badge: 'Break Mode (No XP)',
    seconds: 5 * 60,
    durationPayload: 0,
    rewardsXp: false,
  },
  demo: {
    id: 'demo',
    label: '5 Sec',
    sub: '(Demo)',
    badge: 'DEMO MODE (+50 XP)',
    seconds: 5,
    durationPayload: 25,
    rewardsXp: true,
  },
};

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function Timer() {
  const { setUser } = useAuth();
  const [modeKey, setModeKey] = useState('focus');
  const [timeLeft, setTimeLeft] = useState(MODES.focus.seconds);
  const [isRunning, setIsRunning] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }
  const [saving, setSaving] = useState(false);

  const endTimeRef = useRef(null);
  const completedRef = useRef(false);

  const currentMode = MODES[modeKey];

  const handleModeChange = (nextKey) => {
    setIsRunning(false);
    setModeKey(nextKey);
    setTimeLeft(MODES[nextKey].seconds);
    setFeedback(null);
    completedRef.current = false;
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(currentMode.seconds);
    setFeedback(null);
    completedRef.current = false;
  };

  const triggerViolation = useCallback(
    (isManualTest = false) => {
      setIsRunning(false);
      setTimeLeft(MODES[modeKey].seconds);
      completedRef.current = false;
      setFeedback({
        type: 'error',
        text: isManualTest
          ? 'Tab protection triggered.'
          : 'You switched tabs, so your focus session is disrupted! Please restart.',
      });
    },
    [modeKey]
  );

  const handleSessionComplete = useCallback(async () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsRunning(false);

    if (!currentMode.rewardsXp) {
      setFeedback({
        type: 'success',
        text: 'Break completed! No XP earned during breaks.',
      });
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/game/complete-session', {
        duration: currentMode.durationPayload,
      });

      if (res.data?.user) {
        setUser((prev) => ({ ...prev, ...res.data.user }));
      }

      setFeedback({
        type: 'success',
        text: res.data?.message || '+50 XP earned! Focus session saved.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Session could not be saved to the server.',
      });
    } finally {
      setSaving(false);
    }
  }, [currentMode, setUser]);

  // Date.now() bazlı geri sayım
  useEffect(() => {
    if (!isRunning) return;

    endTimeRef.current = Date.now() + timeLeft * 1000;

    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((endTimeRef.current - Date.now()) / 1000)
      );
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        handleSessionComplete();
      }
    }, 250);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, handleSessionComplete]);

  // Anti-Exploit: Sekme Koruması (Sadece odak/demo modunda çalışır)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isRunning && currentMode.rewardsXp) {
        triggerViolation(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isRunning, currentMode.rewardsXp, triggerViolation]);

  const handleToggleStart = () => {
    if (timeLeft === 0) {
      setTimeLeft(currentMode.seconds);
    }
    completedRef.current = false;
    setFeedback(null);
    setIsRunning((prev) => !prev);
  };

  return (
    <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 shadow-lg flex-1 flex flex-col justify-between gap-2.5">
      {/* Üst Başlık + Modlar */}
      <div className="space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <h2 className="text-xs font-mono font-bold tracking-wider text-slate-200 uppercase truncate">
              Focus Timer (Pomodoro)
            </h2>
          </div>

          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 whitespace-nowrap shrink-0">
            {currentMode.badge}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1 font-mono text-[11px]">
          {Object.values(MODES).map((m) => {
            const active = modeKey === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeChange(m.id)}
                className={`py-1.5 px-2 rounded-md transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white font-semibold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.id === 'demo' && <Zap className="w-3 h-3 text-amber-300 shrink-0" />}
                <span>{m.label}</span>
                <span className="text-[10px] opacity-75 hidden sm:inline">
                  ({m.sub})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dijital Ekran (Esnek merkez) */}
      <div className="flex-1 bg-slate-950 border border-slate-800/90 rounded-xl py-3 px-4 flex flex-col items-center justify-center min-h-[92px]">
        <div className="text-4xl xl:text-5xl font-mono font-bold tracking-widest text-white tabular-nums leading-none">
          {formatTime(timeLeft)}
        </div>
        <div className="mt-2 flex items-center justify-center gap-2 text-[11px] font-mono text-slate-400">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-indigo-400'
            }`}
          />
          <span className="truncate">
            {saving
              ? 'XP Saving...'
              : isRunning
              ? currentMode.rewardsXp
                ? 'Focus Mode — Don\'t Disturb'
                : 'Break Time — Resting'
              : 'Ready — Start Your Task'}
          </span>
        </div>
      </div>

      {/* Bildirim + Aksiyonlar + Alt Bar */}
      <div className="space-y-2 shrink-0">
        {feedback && (
          <div
            className={`px-3 py-1.5 rounded-lg border text-[11px] font-mono flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{feedback.text}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleStart}
            disabled={saving}
            className={`flex-1 py-2.5 px-4 rounded-lg font-mono text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" /> PAUSE
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> FOCUS
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="py-2.5 px-3.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 font-mono text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" /> RESET
          </button>
        </div>

        <div className="flex items-center justify-between bg-slate-950/80 border border-slate-800/80 rounded-lg px-3 py-1.5 text-[11px] font-mono">
          <div className="flex items-center gap-1.5">
            {currentMode.rewardsXp ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className="text-slate-400">Tab Protection:</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                currentMode.rewardsXp
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {currentMode.rewardsXp ? 'ACTIVE' : 'BREAK'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => triggerViolation(true)}
            className="text-rose-400 hover:text-rose-300 text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0"
          >
            <ShieldAlert className="w-3 h-3" /> Test Tab Protection
          </button>
        </div>
      </div>
    </section>
  );
}
