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
    seconds: 25 * 60,
    durationPayload: 25,
    rewardsXp: true,
  },
  break: {
    id: 'break',
    label: '5 Min',
    sub: 'Break',
    seconds: 5 * 60,
    durationPayload: 0,
    rewardsXp: false,
  },
  demo: {
    id: 'demo',
    label: '5 Sec',
    sub: 'Demo',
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
  const [customMinutes, setCustomMinutes] = useState(25);
  const [customInput, setCustomInput] = useState('25');
  const [tabProtection, setTabProtection] = useState(true);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);

  const endTimeRef = useRef(null);
  const completedRef = useRef(false);

  const currentMode = MODES[modeKey];
  const activeDuration = modeKey === 'focus' ? customMinutes : currentMode.durationPayload;
  const totalSeconds = modeKey === 'focus' ? customMinutes * 60 : currentMode.seconds;
  const xpRate = tabProtection ? 2 : 1;
  const expectedXp = currentMode.rewardsXp ? activeDuration * xpRate : 0;

  // Lock duration & protection controls while running or mid-session paused
  const isLocked = isRunning || (timeLeft > 0 && timeLeft !== totalSeconds);

  const applyCustomMinutes = (value) => {
    if (isLocked) return;
    const clamped = Math.min(120, Math.max(10, parseInt(value, 10) || 10));
    setCustomMinutes(clamped);
    setCustomInput(String(clamped));
    if (modeKey === 'focus') {
      setTimeLeft(clamped * 60);
    }
  };

  const handleInputChange = (e) => {
    if (isLocked) return;
    const raw = e.target.value;
    setCustomInput(raw);
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= 10 && parsed <= 120) {
      setCustomMinutes(parsed);
      if (modeKey === 'focus') {
        setTimeLeft(parsed * 60);
      }
    }
  };

  const handleModeChange = (nextKey) => {
    setIsRunning(false);
    setModeKey(nextKey);
    setTimeLeft(nextKey === 'focus' ? customMinutes * 60 : MODES[nextKey].seconds);
    setFeedback(null);
    completedRef.current = false;
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(totalSeconds);
    setFeedback(null);
    completedRef.current = false;
  };

  const triggerViolation = useCallback(
    (isManualTest = false) => {
      setIsRunning(false);
      setTimeLeft(totalSeconds);
      completedRef.current = false;
      setFeedback({
        type: 'error',
        text: isManualTest
          ? 'Tab protection tested: Session cancelled.'
          : 'You switched tabs, so your focus session was disrupted! Restart.',
      });
    },
    [totalSeconds]
  );

  const handleSessionComplete = useCallback(async () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsRunning(false);

    if (!currentMode.rewardsXp) {
      setFeedback({
        type: 'success',
        text: 'Break completed! Ready for your next focus session.',
      });
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/game/complete-session', {
        duration: activeDuration,
        tabProtection,
      });

      if (res.data?.user) {
        setUser((prev) => ({ ...prev, ...res.data.user }));
      }

      setFeedback({
        type: 'success',
        text: `+${res.data?.xpEarned ?? expectedXp} XP earned! Focus session saved.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Session could not be saved to the server.',
      });
    } finally {
      setSaving(false);
    }
  }, [currentMode.rewardsXp, activeDuration, tabProtection, expectedXp, setUser]);

  // Timestamp-based countdown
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

  // Anti-Exploit: Tab Protection (Active only when enabled on XP-rewarding modes)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isRunning && currentMode.rewardsXp && tabProtection) {
        triggerViolation(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isRunning, currentMode.rewardsXp, tabProtection, triggerViolation]);

  const handleToggleStart = () => {
    if (timeLeft === 0) {
      setTimeLeft(totalSeconds);
    }
    completedRef.current = false;
    setFeedback(null);
    setIsRunning((prev) => !prev);
  };

  const badgeText = !currentMode.rewardsXp
    ? 'BREAK MODE'
    : modeKey === 'demo'
    ? `DEMO (+${expectedXp} XP)`
    : `FOCUS (+${expectedXp} XP)`;

  return (
    <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 shadow-lg flex-1 flex flex-col justify-between gap-2.5">
      {/* Header + Mode Tabs */}
      <div className="space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <h2 className="text-xs font-mono font-bold tracking-wider text-slate-200 uppercase truncate">
              Focus Timer (Pomodoro)
            </h2>
          </div>

          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 whitespace-nowrap shrink-0">
            {badgeText}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1 font-mono text-[11px]">
          {Object.values(MODES).map((m) => {
            const active = modeKey === m.id;
            const tabLabel = m.id === 'focus' ? `${customMinutes} Min` : m.label;
            const tabSub =
              m.id === 'focus' ? `+${customMinutes * xpRate} XP` : m.sub;

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeChange(m.id)}
                className={`py-1.5 px-1.5 rounded-md transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white font-semibold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.id === 'demo' && <Zap className="w-3 h-3 text-amber-300 shrink-0" />}
                <span>{tabLabel}</span>
                <span className="text-[10px] opacity-75 hidden xl:inline">
                  ({tabSub})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Digital Display + Custom Duration Controls */}
      <div className="flex-1 bg-slate-950 border border-slate-800/90 rounded-xl py-3 px-4 flex flex-col items-center justify-center min-h-[104px]">
        <div className="text-4xl xl:text-5xl font-mono font-bold tracking-widest text-white tabular-nums leading-none">
          {formatTime(timeLeft)}
        </div>

        {modeKey === 'focus' && (
          <div className="mt-2.5 flex items-center gap-1.5 font-mono text-[11px]">
            {[15, 25, 45, 60].map((min) => (
              <button
                key={min}
                type="button"
                disabled={isLocked}
                onClick={() => applyCustomMinutes(min)}
                className={`px-2 py-0.5 rounded border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  customMinutes === min
                    ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300 font-semibold'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {min}m
              </button>
            ))}
            <input
              type="number"
              min={10}
              max={120}
              disabled={isLocked}
              value={customInput}
              onChange={handleInputChange}
              onBlur={() => applyCustomMinutes(customInput)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyCustomMinutes(customInput);
              }}
              title="Custom minutes (10–120)"
              className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white focus:outline-none focus:border-indigo-500 disabled:opacity-40"
            />
          </div>
        )}

        <div className="mt-2 flex items-center justify-center gap-2 text-[11px] font-mono text-slate-400">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-indigo-400'
            }`}
          />
          <span className="truncate">
            {saving
              ? 'Saving XP...'
              : isRunning
              ? !currentMode.rewardsXp
                ? 'Break Time — Resting'
                : tabProtection
                ? 'Strict Focus — Do not switch tabs'
                : 'Relaxed Focus — Tab switch allowed'
              : 'Ready — Start Your Task'}
          </span>
        </div>
      </div>

      {/* Feedback + Action Buttons + Tab Protection Toggle */}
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
          <div className="flex items-center gap-2">
            {currentMode.rewardsXp && tabProtection ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            )}
            <span className="text-slate-400">Tab Protection:</span>

            {currentMode.rewardsXp ? (
              <button
                type="button"
                disabled={isLocked}
                onClick={() => setTabProtection((prev) => !prev)}
                title={isLocked ? 'Reset timer to change' : 'Toggle Tab Protection'}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  tabProtection
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                    : 'bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25'
                }`}
              >
                {tabProtection ? 'ON (100% XP)' : 'OFF (50% XP)'}
              </button>
            ) : (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">
                BREAK
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!tabProtection || !currentMode.rewardsXp}
            onClick={() => triggerViolation(true)}
            className="text-rose-400 hover:text-rose-300 disabled:opacity-35 disabled:cursor-not-allowed text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0"
          >
            <ShieldAlert className="w-3 h-3" /> Test
          </button>
        </div>
      </div>
    </section>
  );
}