import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronRight, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import type { Routine } from '../types/planner';
import { JELLY_TAP_SPRING, LIQUID_SPRING, LiquidButton, LiquidModal } from './liquid/LiquidGlass';

export function RoutinePlayerModal({
  routine,
  open,
  onClose,
  onComplete,
}: {
  routine: Routine | null;
  open: boolean;
  onClose: () => void;
  onComplete: (routineId: string) => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (open && routine) {
      setStepIdx(0);
      setSecondsLeft((routine.steps[0]?.minutes ?? 1) * 60);
      setRunning(false);
      setFinished(false);
    }
  }, [open, routine]);

  useEffect(() => {
    if (!running || !open || finished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, open, finished]);

  if (!routine) return null;

  const currentStep = routine.steps[stepIdx];
  const progress = Math.round(((stepIdx + (finished ? 1 : 0)) / Math.max(1, routine.steps.length)) * 100);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleNext = () => {
    if (stepIdx < routine.steps.length - 1) {
      const next = stepIdx + 1;
      setStepIdx(next);
      setSecondsLeft((routine.steps[next]?.minutes ?? 1) * 60);
      setRunning(false);
    } else {
      setFinished(true);
      setRunning(false);
      onComplete(routine.id);
    }
  };

  return (
    <LiquidModal open={open} onClose={onClose} maxWidthClass="max-w-md" ariaLabel={`${routine.name} step player`}>
      <div className="p-6 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--mm-accent)' }}>
              Step-by-step routine
            </p>
            <h2 className="font-display text-xl font-semibold mt-0.5" style={{ color: 'var(--mm-ink)' }}>
              {routine.name}
            </h2>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="p-2 rounded-full mm-muted cursor-pointer"
            style={{ color: 'var(--mm-ink-muted)' }}
            aria-label="Close routine player"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        {/* Liquid progress track */}
        <div className="space-y-1.5">
          <div className="h-2 rounded-full overflow-hidden mm-muted">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: 'var(--mm-accent)' }}
              animate={{ width: `${progress}%` }}
              transition={LIQUID_SPRING}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
            <span>{finished ? 'Complete' : `Step ${stepIdx + 1} of ${routine.steps.length}`}</span>
            <span>{progress}%</span>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {finished ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={LIQUID_SPRING}
              className="py-6 text-center space-y-3"
            >
              <div
                className="w-16 h-16 rounded-full mx-auto flex items-center justify-center mm-glass-sage"
                style={{ color: 'var(--mm-sub-sage-ink)' }}
              >
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Nicely done.
              </h3>
              <p className="text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
                One small rhythm at a time adds up quietly.
              </p>
              <LiquidButton
                variant="primary"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full text-sm font-medium mt-2 cursor-pointer"
              >
                Return to Today
              </LiquidButton>
            </motion.div>
          ) : (
            <motion.div
              key={currentStep?.id}
              initial={{ opacity: 0, x: 24, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -24, scale: 0.97 }}
              transition={LIQUID_SPRING}
              className="space-y-5"
            >
              <div className="mm-glass-sky rounded-[24px] p-6 text-center space-y-2">
                <p className="text-xs font-medium" style={{ color: 'var(--mm-sub-sky-ink)' }}>
                  Just this one step
                </p>
                <p className="font-display text-xl font-semibold leading-snug" style={{ color: 'var(--mm-ink)' }}>
                  {currentStep?.title}
                </p>
                <p className="text-2xl font-mono-num font-semibold pt-2" style={{ color: 'var(--mm-accent)' }}>
                  {mins}:{secs}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={JELLY_TAP_SPRING}
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft((currentStep?.minutes ?? 1) * 60);
                  }}
                  className="p-3 rounded-full mm-btn-secondary cursor-pointer"
                  aria-label="Reset timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </motion.button>

                <LiquidButton
                  variant="secondary"
                  onClick={() => setRunning((v) => !v)}
                  className="flex-1 py-3 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{running ? 'Pause timer' : 'Start timer'}</span>
                </LiquidButton>

                <LiquidButton
                  variant="primary"
                  onClick={handleNext}
                  className="flex-1 py-3 rounded-full text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{stepIdx === routine.steps.length - 1 ? 'Finish' : 'Done'}</span>
                  {stepIdx < routine.steps.length - 1 && <ChevronRight className="w-4 h-4" />}
                </LiquidButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </LiquidModal>
  );
}
