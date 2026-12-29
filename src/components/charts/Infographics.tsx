import { motion } from 'framer-motion';

export interface MoodBubbleDatum {
  key: string;
  label: string;
  count: number;
  color: string;
  glow: string;
}

/**
 * Overlapping proportional translucent liquid-glass bubble chart inspired by
 * soft tactile wellness infographics. Scales smoothly with elastic spring physics.
 */
export function MoodBubbleChart({
  data,
  onSelect,
}: {
  data: MoodBubbleDatum[];
  onSelect?: (key: string) => void;
}) {
  const nonZero = data.filter((d) => d.count > 0).sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...nonZero.map((d) => d.count));

  if (nonZero.length === 0) {
    return (
      <div className="py-10 text-center text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
        Log a few daily check-ins to watch your mood bubbles grow.
      </div>
    );
  }

  // Deterministic organic cluster layout positions (percent of viewBox 340x210)
  const slots = [
    { cx: 122, cy: 106 },
    { cx: 205, cy: 118 },
    { cx: 268, cy: 76 },
    { cx: 170, cy: 176 },
    { cx: 64, cy: 158 },
  ];

  return (
    <div className="space-y-4">
      <div className="w-full max-w-[360px] mx-auto">
        <svg viewBox="0 0 340 220" className="w-full h-auto overflow-visible" role="img" aria-label="Mood overview bubble chart">
          <defs>
            {nonZero.map((d) => (
              <radialGradient key={`grad-${d.key}`} id={`bubble-grad-${d.key}`} cx="34%" cy="30%" r="68%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.68)" />
                <stop offset="36%" stopColor={d.color} stopOpacity="0.92" />
                <stop offset="100%" stopColor={d.glow} stopOpacity="0.95" />
              </radialGradient>
            ))}
          </defs>
          {nonZero.slice(0, 5).map((d, idx) => {
            const slot = slots[idx] ?? slots[0];
            const r = Math.max(22, Math.min(58, 22 + (d.count / max) * 36));
            return (
              <motion.g
                key={d.key}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                transition={{
                  type: 'spring',
                  mass: 0.85,
                  stiffness: 260,
                  damping: 19,
                  delay: idx * 0.06,
                }}
                style={{ transformOrigin: `${slot.cx}px ${slot.cy}px`, cursor: onSelect ? 'pointer' : 'default' }}
                onClick={() => onSelect?.(d.key)}
              >
                <circle
                  cx={slot.cx}
                  cy={slot.cy + 8}
                  r={r * 0.9}
                  fill={d.glow}
                  opacity="0.24"
                  filter="blur(8px)"
                />
                <circle
                  cx={slot.cx}
                  cy={slot.cy}
                  r={r}
                  fill={`url(#bubble-grad-${d.key})`}
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="1.5"
                />
                <text
                  x={slot.cx}
                  y={slot.cy + 7}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  className="font-display font-bold tabular-nums"
                  style={{
                    fontSize: r > 40 ? '24px' : r > 28 ? '18px' : '14px',
                    textShadow: '0 1px 4px rgba(0,0,0,0.2)',
                  }}
                >
                  {d.count}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs" style={{ color: 'var(--mm-ink-muted)' }}>
        {nonZero.map((d) => (
          <span key={d.key} className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
            <span>{d.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Semi-circle SVG Nutrition & Energy Arc Gauge with animated fill stroke.
 */
export function NutritionArcGauge({
  calories,
  goal,
  protein,
  carbs,
  fat,
}: {
  calories: number;
  goal: number;
  protein: number;
  carbs: number;
  fat: number;
}) {
  const pct = Math.min(1, Math.max(0, calories / Math.max(1, goal)));
  const r = 74;
  const arcLen = Math.PI * r;
  const dashOffset = arcLen * (1 - pct);

  const macros = [
    { label: 'Protein', val: protein, target: 90, color: '#4E8FE0' },
    { label: 'Carbs', val: carbs, target: 220, color: '#E09A48' },
    { label: 'Healthy fats', val: fat, target: 65, color: '#5DA677' },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-[184px] shrink-0">
        <svg viewBox="0 0 180 104" className="w-full h-auto" role="img" aria-label={`Nutrition gauge ${calories} of ${goal} calories`}>
          <path
            d="M 16 90 A 74 74 0 0 1 164 90"
            fill="none"
            stroke="var(--mm-border-strong)"
            strokeWidth="14"
            strokeLinecap="round"
            opacity="0.45"
          />
          <motion.path
            d="M 16 90 A 74 74 0 0 1 164 90"
            fill="none"
            stroke="var(--mm-accent)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            initial={{ strokeDashoffset: arcLen }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.9 }}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 text-center">
          <div className="font-display text-2xl font-semibold tabular-nums leading-none" style={{ color: 'var(--mm-ink)' }}>
            {calories}
          </div>
          <div className="text-[11px] mt-1 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
            of ~{goal} kcal
          </div>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        {macros.map((m) => {
          const widthPct = Math.min(100, Math.round((m.val / m.target) * 100));
          return (
            <div key={m.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--mm-ink-muted)' }}>{m.label}</span>
                <span className="font-mono-num" style={{ color: 'var(--mm-ink)' }}>
                  {m.val}g / {m.target}g
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden mm-muted">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: m.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${widthPct}%` }}
                  transition={{ type: 'spring', stiffness: 160, damping: 22 }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Animated liquid-fill Savings Jar showing progress toward a goal.
 */
export function SavingsLiquidJar({
  title,
  saved,
  target,
  currency,
  color = 'var(--mm-accent)',
}: {
  title: string;
  saved: number;
  target: number;
  currency: string;
  color?: string;
}) {
  const pct = Math.min(100, Math.round((saved / Math.max(1, target)) * 100));
  return (
    <div className="flex items-center gap-4">
      <div className="relative w-14 h-[72px] shrink-0 rounded-b-[18px] rounded-t-[8px] border overflow-hidden mm-surface-flat">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-2 bg-white/40 border-b border-white/50 z-[2]"
        />
        <motion.div
          className="absolute inset-x-0 bottom-0"
          style={{
            background: `linear-gradient(180deg, color-mix(in srgb, ${color} 78%, white 22%) 0%, ${color} 100%)`,
          }}
          initial={{ height: 0 }}
          animate={{ height: `${Math.max(6, pct)}%` }}
          transition={{ type: 'spring', stiffness: 110, damping: 18, mass: 0.95 }}
        >
          <div className="w-[200%] h-2 -mt-1 rounded-full bg-white/35 animate-mm-wave" />
        </motion.div>
        <span
          className="absolute inset-0 flex items-center justify-center text-[11px] font-mono-num font-semibold z-[3]"
          style={{
            color: pct > 45 ? '#FFFFFF' : 'var(--mm-ink)',
            textShadow: pct > 45 ? '0 1px 3px rgba(0,0,0,0.28)' : 'none',
          }}
        >
          {pct}%
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate" style={{ color: 'var(--mm-ink)' }}>
          {title}
        </p>
        <p className="text-xs font-mono-num mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
          {currency}{saved.toLocaleString()} of {currency}{target.toLocaleString()}
        </p>
      </div>
    </div>
  );
}

/**
 * Segmented Budget Battery showing monthly spend capacity at a glance.
 */
export function BudgetBatteryBar({
  spent,
  cap,
  segments = 10,
}: {
  spent: number;
  cap: number;
  segments?: number;
}) {
  const ratio = Math.min(1, Math.max(0, 1 - spent / Math.max(1, cap)));
  const activeCount = Math.round(ratio * segments);
  const hue =
    ratio > 0.45 ? 'var(--mm-success)' : ratio > 0.2 ? 'var(--mm-warning)' : 'var(--mm-danger)';

  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`Budget battery ${Math.round(ratio * 100)}% left`}>
      <div className="flex-1 flex items-center gap-1.5 p-1.5 rounded-[18px] mm-surface-flat">
        {Array.from({ length: segments }).map((_, i) => {
          const filled = i < activeCount;
          return (
            <motion.div
              key={i}
              initial={{ scaleY: 0.4, opacity: 0.3 }}
              animate={{ scaleY: 1, opacity: filled ? 1 : 0.22 }}
              transition={{
                type: 'spring',
                stiffness: 340,
                damping: 22,
                delay: i * 0.025,
              }}
              className="flex-1 h-6 rounded-[8px]"
              style={{
                backgroundColor: filled ? hue : 'var(--mm-border-strong)',
                boxShadow: filled ? 'inset 0 1px 0.5px rgba(255,255,255,0.45)' : 'none',
              }}
            />
          );
        })}
      </div>
      <div className="w-1.5 h-5 rounded-full mm-surface-flat shrink-0" />
    </div>
  );
}
