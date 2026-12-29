import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { PlannerStore } from '../hooks/usePlannerStore';
import type { BudgetCategory, DumpTag, LifeArea } from '../types/planner';
import { todayKey } from '../utils/dates';
import {
  JELLY_TAP_SPRING,
  LiquidButton,
  LiquidModal,
  LiquidSegmentedControl,
} from './liquid/LiquidGlass';

interface Props {
  open: boolean;
  onClose: () => void;
  store: PlannerStore;
  onCaptured?: (message: string) => void;
}

type CaptureKind = 'task' | 'dump' | 'event' | 'expense';

export function QuickCaptureModal({ open, onClose, store, onCaptured }: Props) {
  const [kind, setKind] = useState<CaptureKind>('task');
  const [text, setText] = useState('');
  const [date, setDate] = useState(todayKey());
  const [amount, setAmount] = useState('');
  const [time, setTime] = useState('10:00');
  const [area, setArea] = useState<LifeArea>('Personal');
  const [dumpTag, setDumpTag] = useState<DumpTag>('Idea');
  const [category, setCategory] = useState<BudgetCategory>('Groceries');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;

    if (kind === 'task') {
      store.addTask({
        title: cleaned,
        date,
        durationMin: 25,
        completed: false,
        priority: 'normal',
        area,
        energy: 'steady',
      });
      onCaptured?.('Task saved quietly.');
    } else if (kind === 'dump') {
      store.addDumpItem({ text: cleaned, tag: dumpTag });
      onCaptured?.('Parked in Brain Dump.');
    } else if (kind === 'event') {
      store.addEvent({ title: cleaned, date, time, area });
      onCaptured?.('Added to calendar.');
    } else if (kind === 'expense') {
      const val = parseFloat(amount);
      if (isNaN(val) || val <= 0) return;
      store.addTransaction({
        title: cleaned,
        amount: val,
        type: 'expense',
        category,
        date,
      });
      onCaptured?.('Expense logged.');
    }

    setText('');
    setAmount('');
    onClose();
  };

  return (
    <LiquidModal open={open} onClose={onClose} align="bottom" maxWidthClass="max-w-lg" ariaLabel="Quick capture">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
            Quick capture
          </h2>
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            transition={JELLY_TAP_SPRING}
            onClick={onClose}
            className="p-2 rounded-full mm-muted cursor-pointer"
            style={{ color: 'var(--mm-ink-muted)' }}
            aria-label="Close capture"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        <LiquidSegmentedControl
          layoutId="capture-kind-droplet"
          fullWidth
          size="sm"
          value={kind}
          onChange={setKind}
          className="mb-4"
          options={[
            { value: 'task', label: 'Task' },
            { value: 'dump', label: 'Dump' },
            { value: 'event', label: 'Event' },
            { value: 'expense', label: 'Spend' },
          ]}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              kind === 'dump'
                ? 'Get it out of your head before it slips...'
                : kind === 'expense'
                  ? 'What did you spend on?'
                  : kind === 'event'
                    ? 'Event title...'
                    : 'What needs doing?'
            }
            className="mm-input w-full min-h-[46px] px-4 rounded-[16px] text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            {kind !== 'dump' && (
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--mm-ink-muted)' }}>
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mm-input w-full min-h-[42px] px-3 rounded-[14px] text-sm"
                />
              </div>
            )}

            {kind === 'task' && (
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--mm-ink-muted)' }}>
                  Life area
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value as LifeArea)}
                  className="mm-input w-full min-h-[42px] px-3 rounded-[14px] text-sm"
                >
                  {['Personal', 'Work', 'Health', 'Creative', 'Home', 'Rest'].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {kind === 'dump' && (
              <div className="col-span-2">
                <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
                  Tag
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['Idea', 'Task', 'Worry', 'Someday', 'Link'] as DumpTag[]).map((t) => (
                    <motion.button
                      key={t}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      transition={JELLY_TAP_SPRING}
                      onClick={() => setDumpTag(t)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors"
                      style={{
                        backgroundColor: dumpTag === t ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                        color: dumpTag === t ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
                      }}
                    >
                      {t}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {kind === 'event' && (
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--mm-ink-muted)' }}>
                  Time
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="mm-input w-full min-h-[42px] px-3 rounded-[14px] text-sm"
                />
              </div>
            )}

            {kind === 'expense' && (
              <>
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--mm-ink-muted)' }}>
                    Amount ({store.state.preferences.currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="mm-input w-full min-h-[42px] px-3 rounded-[14px] text-sm font-mono-num"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs mb-1" style={{ color: 'var(--mm-ink-muted)' }}>
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BudgetCategory)}
                    className="mm-input w-full min-h-[42px] px-3 rounded-[14px] text-sm"
                  >
                    {['Groceries', 'Home & Bills', 'Transport', 'Health', 'Joy & Fun', 'Work & Tools', 'Savings'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <LiquidButton
              type="button"
              variant="secondary"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-sm font-medium cursor-pointer"
            >
              Cancel
            </LiquidButton>
            <LiquidButton
              type="submit"
              variant="primary"
              className="px-5 py-2.5 rounded-full text-sm font-medium cursor-pointer"
            >
              Save
            </LiquidButton>
          </div>
        </form>
      </div>
    </LiquidModal>
  );
}
