import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { PlannerTask } from '../../types/planner';
import {
  playGentleChime,
  setAmbientSound,
  stopAmbientSound,
  updateAmbientVolume,
  type AmbientKind,
} from '../../utils/audio';
import { todayKey } from '../../utils/dates';

interface Props {
  store: PlannerStore;
  initialTask?: PlannerTask | null;
  onExit: () => void;
}

const PRESETS = [5, 15, 25, 45, 60];
const SOUNDS: { id: AmbientKind; label: string }[] = [
  { id: 'off', label: 'Silent' },
  { id: 'brown', label: 'Brown noise' },
  { id: 'pink', label: 'Soft pink' },
  { id: 'rain', label: 'Gentle rain' },
];

export function FocusModeView({ store, initialTask, onExit }: Props) {
  const openTasks = store.state.tasks.filter((t) => t.date === todayKey() && !t.completed);
  const [selectedId, setSelectedId] = useState<string>(initialTask?.id || openTasks[0]?.id || '');
  const activeTask = store.state.tasks.find((t) => t.id === selectedId);

  const defaultMinutes = activeTask?.durationMin && activeTask.durationMin <= 60 ? activeTask.durationMin : 25;
  const [durationMin, setDurationMin] = useState<number>(defaultMinutes);
  const [secondsLeft, setSecondsLeft] = useState<number>(defaultMinutes * 60);
  const [running, setRunning] = useState(false);
  const [sound, setSound] = useState<AmbientKind>('off');
  const [volume, setVolume] = useState(0.18);
  const [finishedBanner, setFinishedBanner] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          setFinishedBanner(true);
          playGentleChime('bell');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    return () => {
      stopAmbientSound();
    };
  }, []);

  const handleSoundChange = (next: AmbientKind) => {
    setSound(next);
    setAmbientSound(next, volume);
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    updateAmbientVolume(v);
  };

  const applyPreset = (mins: number) => {
    setRunning(false);
    setFinishedBanner(false);
    setDurationMin(mins);
    setSecondsLeft(mins * 60);
  };

  const resetTimer = () => {
    setRunning(false);
    setFinishedBanner(false);
    setSecondsLeft(durationMin * 60);
  };

  const totalSec = Math.max(60, durationMin * 60);
  const progress = 1 - secondsLeft / totalSec;
  const minsDisplay = Math.floor(secondsLeft / 60);
  const secsDisplay = secondsLeft % 60;
  const radius = 116;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-8 animate-mm-enter">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            stopAmbientSound();
            onExit();
          }}
          className="mm-btn-secondary px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Standard</span>
        </button>
        <span className="text-xs font-medium" style={{ color: 'var(--mm-ink-muted)' }}>
          Single-task focus room
        </span>
      </div>

      <div className="relative mm-surface rounded-[32px] p-6 sm:p-10 text-center overflow-hidden">
        <img
          src="/src/assets/images/today_hero_glass_1798536297357.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-20 dark:opacity-12 pointer-events-none"
        />
        <div className="relative">
        {/* Active Task Picker */}
        <div className="max-w-lg mx-auto mb-6">
          <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--mm-ink-subtle)' }}>
            Focusing gently on
          </p>
          {openTasks.length > 0 ? (
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                const next = store.state.tasks.find((t) => t.id === e.target.value);
                if (next) applyPreset(Math.min(60, next.durationMin || 25));
              }}
              className="mm-input w-full px-4 py-2.5 rounded-xl text-sm sm:text-base font-medium text-center cursor-pointer"
            >
              {openTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          ) : (
            <p className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Open focus session
            </p>
          )}
        </div>

        {/* Visual Time-Blindness Countdown Ring */}
        <div className="relative inline-flex items-center justify-center my-2">
          <svg width="268" height="268" viewBox="0 0 268 268" className="-rotate-90">
            <circle
              cx="134"
              cy="134"
              r={radius}
              fill="none"
              stroke="var(--mm-surface-muted)"
              strokeWidth="12"
            />
            <circle
              cx="134"
              cy="134"
              r={radius}
              fill="none"
              stroke="var(--mm-accent)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 900ms linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono-num text-5xl font-medium tracking-tight" style={{ color: 'var(--mm-ink)' }}>
              {String(minsDisplay).padStart(2, '0')}:{String(secsDisplay).padStart(2, '0')}
            </span>
            <span className="text-xs mt-2" style={{ color: 'var(--mm-ink-muted)' }}>
              {finishedBanner
                ? 'Session complete — take a breath'
                : running
                  ? 'Time is flowing gently'
                  : 'Ready when you are'}
            </span>
          </div>
        </div>

        {/* Presets */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap mt-6">
          {PRESETS.map((m) => {
            const active = durationMin === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => applyPreset(m)}
                className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-medium tabular-nums cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--mm-accent-soft)' : 'var(--mm-surface-muted)',
                  color: active ? 'var(--mm-accent)' : 'var(--mm-ink-muted)',
                }}
              >
                {m}m
              </button>
            );
          })}
        </div>

        {/* Primary Controls */}
        <div className="flex items-center justify-center gap-3 mt-7">
          <button
            type="button"
            onClick={resetTimer}
            className="mm-btn-secondary w-12 h-12 rounded-full flex items-center justify-center cursor-pointer"
            aria-label="Reset timer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setFinishedBanner(false);
              if (secondsLeft === 0) setSecondsLeft(durationMin * 60);
              setRunning((r) => !r);
            }}
            className="mm-btn-primary px-8 h-12 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pause' : 'Start Focus'}</span>
          </button>
          {activeTask && (
            <button
              type="button"
              onClick={() => {
                store.toggleTask(activeTask.id);
                playGentleChime('soft');
                setRunning(false);
              }}
              className="mm-btn-secondary w-12 h-12 rounded-full flex items-center justify-center cursor-pointer"
              aria-label="Mark task done"
              title="Mark task done"
            >
              <Check className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Offline Ambient Sound Bar */}
        <div className="mt-8 pt-6 border-t" style={{ borderColor: 'var(--mm-border)' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 justify-center sm:justify-start text-xs font-medium" style={{ color: 'var(--mm-ink-muted)' }}>
              {sound === 'off' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" style={{ color: 'var(--mm-accent)' }} />}
              <span>Offline soundscape</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              {SOUNDS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSoundChange(s.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: sound === s.id ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                    color: sound === s.id ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          {sound !== 'off' && (
            <div className="mt-4 max-w-xs mx-auto flex items-center gap-3">
              <span className="text-xs" style={{ color: 'var(--mm-ink-subtle)' }}>Volume</span>
              <input
                type="range"
                min={0.04}
                max={0.4}
                step={0.02}
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="flex-1 accent-[var(--mm-accent)] cursor-pointer"
              />
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
