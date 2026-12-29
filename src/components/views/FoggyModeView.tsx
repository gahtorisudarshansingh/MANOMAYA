import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Droplets, Heart, Sun } from 'lucide-react';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import { todayKey } from '../../utils/dates';

interface Props {
  store: PlannerStore;
  onExit: () => void;
}

const MINIMUM_STEPS = [
  'Drink one small glass of water',
  'Eat anything easy (toast, fruit, yogurt)',
  'Open a curtain for two minutes of daylight',
  'Brush teeth or splash cool water on face',
  'Choose one tiny task — or rest guilt-free',
];

export function FoggyModeView({ store, onExit }: Props) {
  const today = todayKey();
  const checkIn = store.getCheckIn(today);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathingActive, setBreathingActive] = useState(false);

  const oneTinyTask = store.state.tasks.find((t) => t.date === today && !t.completed);
  const safeFoods = store.state.safeFoods.slice(0, 3);
  const gentleRewards = store.state.dopamineMenu.filter((d) => d.section === 'starter').slice(0, 3);

  useEffect(() => {
    if (!breathingActive) return;
    const phases: ('Inhale' | 'Hold' | 'Exhale')[] = ['Inhale', 'Hold', 'Exhale'];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [breathingActive]);

  const toggleStep = (index: number) => {
    setDoneSteps((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  return (
    <div className="max-w-4xl mx-auto py-2 sm:py-4 space-y-6 animate-mm-enter">
      {/* Serene misty hero card */}
      <div className="relative rounded-3xl overflow-hidden mm-surface">
        <div className="relative h-48 sm:h-56 w-full">
          <img
            src="/src/assets/images/foggy_sanctuary_1798535638805.jpg"
            alt="Calm morning mist over quiet hills"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E2E3B]/80 via-[#1E2E3B]/35 to-transparent" />
          <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-white/90 tracking-wide">
                Foggy Day sanctuary
              </span>
              <button
                type="button"
                onClick={onExit}
                className="px-3.5 py-2 rounded-xl bg-white/90 text-[#1D2B36] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Standard</span>
              </button>
            </div>
            <div className="max-w-xl">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white text-balance">
                Low-battery days still count.
              </h1>
              <p className="text-sm text-white/90 mt-1.5 leading-relaxed">
                Overdue lists and extra clutter are hidden for now. Only gentle essentials remain.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Minimum Viable Day checklist */}
        <section className="mm-surface rounded-[28px] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Heart className="w-4 h-4" style={{ color: 'var(--mm-accent)' }} />
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Minimum viable day
            </h2>
          </div>
          <ul className="space-y-2">
            {MINIMUM_STEPS.map((step, i) => {
              const done = doneSteps.includes(i);
              return (
                <li key={step}>
                  <button
                    type="button"
                    onClick={() => toggleStep(i)}
                    className="w-full py-3 px-3 rounded-xl flex items-center gap-3 text-left cursor-pointer transition-colors"
                    style={{
                      backgroundColor: done ? 'var(--mm-accent-soft)' : 'var(--mm-surface-muted)',
                    }}
                  >
                    <span
                      className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: done ? 'var(--mm-accent)' : 'transparent',
                        borderColor: done ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                        color: done ? 'var(--mm-accent-ink)' : 'transparent',
                      }}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span
                      className="text-sm"
                      style={{
                        color: done ? 'var(--mm-ink-muted)' : 'var(--mm-ink)',
                        textDecoration: done ? 'line-through' : 'none',
                      }}
                    >
                      {step}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 pt-4 border-t flex items-center justify-between" style={{ borderColor: 'var(--mm-border)' }}>
            <span className="text-xs flex items-center gap-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              <Droplets className="w-3.5 h-3.5" />
              Water: <span className="tabular-nums font-medium">{checkIn.waterGlasses}</span> glasses
            </span>
            <button
              type="button"
              onClick={() => store.updateCheckIn(today, { waterGlasses: checkIn.waterGlasses + 1 })}
              className="mm-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
            >
              +1 glass
            </button>
          </div>
        </section>

        {/* Guided 4-4-4 Breathing circle */}
        <section className="mm-surface rounded-[28px] p-6 flex flex-col items-center justify-between text-center">
          <div className="w-full text-left">
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Reset breath (4-4-4)
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--mm-ink-muted)' }}>
              Three slow cycles can quiet overwhelm within a minute.
            </p>
          </div>

          <div className="my-6 relative w-36 h-36 flex items-center justify-center">
            <div
              className={`absolute inset-0 rounded-full ${breathingActive ? 'animate-mm-breathe' : ''}`}
              style={{
                backgroundColor: 'var(--mm-accent-soft)',
                border: '1px solid var(--mm-border-strong)',
              }}
            />
            <span className="relative font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              {breathingActive ? breathPhase : 'Ready'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setBreathPhase('Inhale');
              setBreathingActive((a) => !a);
            }}
            className="mm-btn-primary px-6 py-2.5 rounded-full text-sm font-medium cursor-pointer"
          >
            {breathingActive ? 'Pause breathing' : 'Begin 4-4-4 breath'}
          </button>
        </section>
      </div>

      {/* Just ONE Task + Safe Foods + Tiny Sparks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="mm-surface rounded-[28px] p-5">
          <h3 className="font-display text-sm font-semibold mb-2" style={{ color: 'var(--mm-ink)' }}>
            Only one task
          </h3>
          {oneTinyTask ? (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed" style={{ color: 'var(--mm-ink-muted)' }}>
                {oneTinyTask.title}
              </p>
              <button
                type="button"
                onClick={() => store.toggleTask(oneTinyTask.id)}
                className="mm-btn-secondary w-full py-2 rounded-full text-xs font-medium cursor-pointer"
              >
                Mark done
              </button>
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
              Nothing urgent waiting. You are allowed to rest.
            </p>
          )}
        </section>

        <section className="mm-surface rounded-[28px] p-5">
          <h3 className="font-display text-sm font-semibold mb-2" style={{ color: 'var(--mm-ink)' }}>
            Easy safe foods
          </h3>
          <ul className="space-y-2 text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
            {safeFoods.map((f) => (
              <li key={f.id} className="flex items-baseline justify-between gap-2">
                <span className="truncate">{f.title}</span>
                <span className="text-xs tabular-nums shrink-0" style={{ color: 'var(--mm-ink-subtle)' }}>
                  {f.prepMinutes}m
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mm-surface rounded-[28px] p-5">
          <div className="flex items-center gap-1.5 mb-2">
            <Sun className="w-4 h-4" style={{ color: 'var(--mm-accent)' }} />
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Tiny mood lifts
            </h3>
          </div>
          <ul className="space-y-2 text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
            {gentleRewards.map((r) => (
              <li key={r.id}>{r.title}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
