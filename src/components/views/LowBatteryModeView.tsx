import { motion } from 'framer-motion';
import { ArrowLeft, BatteryLow, Check, Droplets, Pill, Utensils } from 'lucide-react';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import { todayKey } from '../../utils/dates';
import { JELLY_TAP_SPRING, LIQUID_SPRING, LiquidButton, LiquidGlassCard } from '../liquid/LiquidGlass';

export function LowBatteryModeView({
  store,
  onExit,
}: {
  store: PlannerStore;
  onExit: () => void;
}) {
  const today = todayKey();
  const checkIn = store.getCheckIn(today);
  const firstMit = store.state.tasks.find((t) => t.date === today && t.priority === 'mit' && !t.completed);
  const todayMeds = store.state.medDoses;
  const allMedsTaken = todayMeds.every((m) => m.takenDates.includes(today));
  const ateToday = store.state.meals.some((m) => m.date === today);

  const stickies = [
    {
      id: 'meds',
      tint: 'amber' as const,
      title: 'Take meds or vitamins',
      sub: allMedsTaken ? 'All taken for today' : 'One sip of water counts',
      done: allMedsTaken || checkIn.medsTaken,
      icon: Pill,
      onToggle: () => {
        if (!allMedsTaken) {
          todayMeds.forEach((m) => {
            if (!m.takenDates.includes(today)) store.toggleMedDose(m.id, today);
          });
        }
        store.updateCheckIn(today, { medsTaken: !checkIn.medsTaken });
      },
    },
    {
      id: 'water',
      tint: 'sky' as const,
      title: 'Drink a glass of water',
      sub: `${checkIn.waterGlasses} of ${checkIn.waterGoal} logged`,
      done: checkIn.waterGlasses >= 1,
      icon: Droplets,
      onToggle: () => store.updateCheckIn(today, { waterGlasses: checkIn.waterGlasses + 1 }),
    },
    {
      id: 'food',
      tint: 'rose' as const,
      title: 'Eat one real thing',
      sub: ateToday ? 'You have a meal planned today' : 'Toast, fruit, or crackers totally count',
      done: ateToday,
      icon: Utensils,
      onToggle: () => {
        if (!ateToday) {
          store.addMeal({
            date: today,
            slot: 'snack',
            title: 'Simple comfort snack plate',
            effort: 'low',
          });
        }
      },
    },
  ];

  return (
    <div className="max-w-xl mx-auto py-4 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--mm-sub-rose-ink)' }}>
          <BatteryLow className="w-4 h-4" />
          <span>Low Battery Mode</span>
        </div>
        <LiquidButton
          variant="secondary"
          onClick={onExit}
          className="px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>I&apos;m ready to come back</span>
        </LiquidButton>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={LIQUID_SPRING}
        className="text-center space-y-1.5 py-2"
      >
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight" style={{ color: 'var(--mm-ink)' }}>
          Only these today.
        </h1>
        <p className="text-sm sm:text-base" style={{ color: 'var(--mm-ink-muted)' }}>
          Everything else can wait. Go gently.
        </p>
      </motion.div>

      <div className="space-y-3.5">
        {stickies.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 16, rotate: i % 2 === 0 ? -0.6 : 0.6 }}
              animate={{ opacity: 1, y: 0, rotate: i % 2 === 0 ? -0.4 : 0.4 }}
              transition={{ ...LIQUID_SPRING, delay: i * 0.06 }}
            >
              <LiquidGlassCard tint={card.tint} interactive className="rounded-[26px] p-5">
                <button
                  type="button"
                  onClick={card.onToggle}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-[16px] bg-white/45 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" style={{ color: 'var(--mm-ink)' }} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`font-display text-base font-semibold ${card.done ? 'line-through opacity-70' : ''}`}
                        style={{ color: 'var(--mm-ink)' }}
                      >
                        {card.title}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                        {card.sub}
                      </p>
                    </div>
                  </div>
                  <motion.span
                    whileTap={{ scale: 0.85 }}
                    transition={JELLY_TAP_SPRING}
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: card.done ? 'var(--mm-success)' : 'rgba(255,255,255,0.5)',
                      borderColor: card.done ? 'var(--mm-success)' : 'rgba(255,255,255,0.8)',
                      color: card.done ? '#FFFFFF' : 'transparent',
                    }}
                  >
                    <Check className="w-4 h-4" />
                  </motion.span>
                </button>
              </LiquidGlassCard>
            </motion.div>
          );
        })}

        {firstMit && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...LIQUID_SPRING, delay: 0.22 }}
          >
            <LiquidGlassCard tint="lavender" interactive className="rounded-[26px] p-5">
              <button
                type="button"
                onClick={() => store.toggleTask(firstMit.id)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium" style={{ color: 'var(--mm-sub-lavender-ink)' }}>
                    Bonus — only if energy rises
                  </p>
                  <p className="font-display text-base font-semibold mt-0.5" style={{ color: 'var(--mm-ink)' }}>
                    {firstMit.title}
                  </p>
                </div>
                <span className="w-8 h-8 rounded-full border border-white/80 bg-white/40 shrink-0" />
              </button>
            </LiquidGlassCard>
          </motion.div>
        )}
      </div>
    </div>
  );
}
