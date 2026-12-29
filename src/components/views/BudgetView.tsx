import { useMemo, useState } from 'react';
import { Clock, Download, Plus, Trash2 } from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import { BudgetBatteryBar, SavingsLiquidJar } from '../charts/Infographics';
import {
  LiquidButton,
  LiquidGlassCard,
  LiquidSegmentedControl,
  LiquidTabPanel,
} from '../liquid/LiquidGlass';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { BudgetCategory } from '../../types/planner';
import { formatCurrency, formatShortDate, getMonthKey, todayKey } from '../../utils/dates';

interface Props {
  store: PlannerStore;
  onNotify: (msg: string) => void;
}

const EXPENSE_CATEGORIES: Exclude<BudgetCategory, 'Income'>[] = [
  'Groceries',
  'Home & Bills',
  'Transport',
  'Health',
  'Joy & Fun',
  'Work & Tools',
  'Savings',
];

export function BudgetView({ store, onNotify }: Props) {
  const { state } = store;
  const currency = state.preferences.currency;
  const currentMonth = getMonthKey(todayKey());

  const [tab, setTab] = useState<'ledger' | 'impulse' | 'goals' | 'audit'>('ledger');
  const [filterCat, setFilterCat] = useState<string>('all');
  const [payoffStrategy, setPayoffStrategy] = useState<'snowball' | 'avalanche'>('snowball');
  const [subName, setSubName] = useState('');
  const [subAmount, setSubAmount] = useState('');
  const [taxTitle, setTaxTitle] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [taxReason, setTaxReason] = useState('');

  // Transaction form
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txCategory, setTxCategory] = useState<BudgetCategory>('Groceries');
  const [txDate, setTxDate] = useState(todayKey());

  // Impulse form
  const [impTitle, setImpTitle] = useState('');
  const [impPrice, setImpPrice] = useState('');
  const [impReason, setImpReason] = useState('');
  const [impHours, setImpHours] = useState<24 | 48 | 72>(48);

  // Savings goal form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');

  const monthTx = useMemo(
    () => state.transactions.filter((t) => getMonthKey(t.date) === currentMonth),
    [state.transactions, currentMonth]
  );

  const totalIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIncome - totalExpenses;

  const filteredTx = useMemo(() => {
    return state.transactions
      .filter((t) => filterCat === 'all' || t.category === filterCat)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, filterCat]);

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    EXPENSE_CATEGORIES.forEach((c) => {
      map[c] = monthTx
        .filter((t) => t.type === 'expense' && t.category === c)
        .reduce((s, t) => s + t.amount, 0);
    });
    return map;
  }, [monthTx]);

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = txTitle.trim();
    const amount = parseFloat(txAmount);
    if (!cleaned || isNaN(amount) || amount <= 0) return;
    store.addTransaction({
      title: cleaned,
      amount,
      type: txType,
      category: txType === 'income' ? 'Income' : txCategory,
      date: txDate,
    });
    setTxTitle('');
    setTxAmount('');
  };

  const handleAddImpulse = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = impTitle.trim();
    const price = parseFloat(impPrice);
    if (!cleaned || isNaN(price) || price <= 0) return;
    store.addImpulse({
      title: cleaned,
      price,
      reason: impReason.trim() || 'Pausing to check if I still want it',
      cooldownHours: impHours,
    });
    setImpTitle('');
    setImpPrice('');
    setImpReason('');
    onNotify(`Parked in ${impHours}h pause room.`);
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = goalTitle.trim();
    const target = parseFloat(goalTarget);
    if (!cleaned || isNaN(target) || target <= 0) return;
    store.addSavingsGoal({ title: cleaned, target, saved: 0 });
    setGoalTitle('');
    setGoalTarget('');
  };

  const exportCsv = () => {
    const header = 'Date,Title,Type,Category,Amount\n';
    const rows = state.transactions
      .map((t) => `${t.date},"${t.title.replace(/"/g, '""')}",${t.type},${t.category},${t.amount}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `steady-budget-${todayKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const waitingImpulse = state.impulseList.filter((i) => i.status === 'waiting');
  const savedFromImpulse = state.impulseList
    .filter((i) => i.status === 'released')
    .reduce((s, i) => s + i.price, 0);

  return (
    <div className="space-y-6 animate-mm-enter">
      <SectionHeroBanner
        imageSrc="/src/assets/images/mindful_glass_objects_1798536302755.jpg"
        imageAlt="Translucent frosted glass spheres resting beside a soft ceramic pebble"
        kicker="Calm money clarity"
        title="Mindful budget"
        subtitle="Shame-free spending tracking with a built-in Impulse Pause waiting room."
      >
        <div className="flex items-center gap-2 flex-wrap">
          <LiquidSegmentedControl
            layoutId="budget-tab-droplet"
            variant="hero"
            size="sm"
            value={tab}
            onChange={(v) => setTab(v)}
            options={[
              { value: 'ledger', label: 'Overview' },
              { value: 'impulse', label: `Pause (${waitingImpulse.length})` },
              { value: 'goals', label: 'Jars' },
              { value: 'audit', label: 'Subs & Tax' },
            ]}
          />

          <select
            value={currency}
            onChange={(e) => store.updatePreferences({ currency: e.target.value as '$' | '₹' | '€' | '£' | '¥' })}
            className="mm-glass-chip min-h-[38px] px-3 rounded-full text-xs font-medium text-white cursor-pointer"
            aria-label="Currency"
          >
            <option value="$" className="text-slate-900">USD ($)</option>
            <option value="₹" className="text-slate-900">INR (₹)</option>
            <option value="€" className="text-slate-900">EUR (€)</option>
            <option value="£" className="text-slate-900">GBP (£)</option>
            <option value="¥" className="text-slate-900">JPY (¥)</option>
          </select>
        </div>
      </SectionHeroBanner>

      {/* KPI Row + Budget Battery & Safe-to-Spend Today */}
      <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <LiquidGlassCard tint="sage" className="rounded-[26px] p-5">
          <p className="text-xs font-medium" style={{ color: 'var(--mm-sub-sage-ink)' }}>Income this month</p>
          <p className="font-mono-num text-2xl font-semibold mt-1" style={{ color: 'var(--mm-ink)' }}>
            {formatCurrency(totalIncome, currency)}
          </p>
        </LiquidGlassCard>
        <LiquidGlassCard tint="peach" className="rounded-[26px] p-5">
          <p className="text-xs font-medium" style={{ color: 'var(--mm-sub-peach-ink)' }}>Outflow this month</p>
          <p className="font-mono-num text-2xl font-semibold mt-1" style={{ color: 'var(--mm-ink)' }}>
            {formatCurrency(totalExpenses, currency)}
          </p>
        </LiquidGlassCard>
        <LiquidGlassCard tint="sky" className="rounded-[26px] p-5">
          <p className="text-xs font-medium" style={{ color: 'var(--mm-sub-sky-ink)' }}>Remaining room</p>
          <p
            className="font-mono-num text-2xl font-semibold mt-1"
            style={{ color: netBalance >= 0 ? 'var(--mm-success)' : 'var(--mm-danger)' }}
          >
            {formatCurrency(netBalance, currency)}
          </p>
        </LiquidGlassCard>
        <LiquidGlassCard tint="amber" className="rounded-[26px] p-5">
          <p className="text-xs font-medium" style={{ color: 'var(--mm-sub-amber-ink)' }}>Safe to spend today</p>
          <p className="font-mono-num text-2xl font-semibold mt-1" style={{ color: 'var(--mm-ink)' }}>
            {formatCurrency(
              Math.max(
                0,
                (state.preferences.monthlyBudgetCap - totalExpenses) /
                  Math.max(
                    1,
                    new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() -
                      new Date().getDate() +
                      1
                  )
              ),
              currency
            )}
          </p>
        </LiquidGlassCard>
      </section>

      <LiquidGlassCard className="rounded-[26px] p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold" style={{ color: 'var(--mm-ink)' }}>
            Budget battery
          </span>
          <span className="font-mono-num" style={{ color: 'var(--mm-ink-muted)' }}>
            {formatCurrency(Math.max(0, state.preferences.monthlyBudgetCap - totalExpenses), currency)} left of{' '}
            {formatCurrency(state.preferences.monthlyBudgetCap, currency)} cap
          </span>
        </div>
        <BudgetBatteryBar spent={totalExpenses} cap={state.preferences.monthlyBudgetCap} segments={12} />
      </LiquidGlassCard>

      <LiquidTabPanel activeKey={tab}>
      {tab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Form + Ledger */}
          <div className="lg:col-span-8 space-y-5">
            <form onSubmit={handleAddTx} className="mm-surface rounded-[28px] p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={txTitle}
                  onChange={(e) => setTxTitle(e.target.value)}
                  placeholder="Entry description..."
                  className="mm-input sm:col-span-5 min-h-[42px] px-3.5 rounded-xl text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder={`Amount (${currency})`}
                  className="mm-input sm:col-span-3 min-h-[42px] px-3.5 rounded-xl text-sm font-mono-num"
                />
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="mm-input sm:col-span-4 min-h-[42px] px-3 rounded-xl text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg mm-muted">
                  <button
                    type="button"
                    onClick={() => setTxType('expense')}
                    className="px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: txType === 'expense' ? 'var(--mm-surface)' : 'transparent',
                      color: txType === 'expense' ? 'var(--mm-ink)' : 'var(--mm-ink-muted)',
                    }}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxType('income')}
                    className="px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: txType === 'income' ? 'var(--mm-surface)' : 'transparent',
                      color: txType === 'income' ? 'var(--mm-ink)' : 'var(--mm-ink-muted)',
                    }}
                  >
                    Income
                  </button>
                </div>

                {txType === 'expense' && (
                  <select
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value as BudgetCategory)}
                    className="mm-input min-h-[38px] px-3 rounded-lg text-xs"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                )}

                <button
                  type="submit"
                  className="mm-btn-primary ml-auto min-h-[38px] px-4 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log entry</span>
                </button>
              </div>
            </form>

            <section className="mm-surface rounded-[28px] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                  Recent entries
                </h2>
                <div className="flex items-center gap-2">
                  <select
                    value={filterCat}
                    onChange={(e) => setFilterCat(e.target.value)}
                    className="mm-input min-h-[34px] px-2.5 rounded-lg text-xs"
                  >
                    <option value="all">All categories</option>
                    <option value="Income">Income</option>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="mm-btn-secondary min-h-[34px] px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>

              {filteredTx.length === 0 ? (
                <p className="text-sm py-6 text-center" style={{ color: 'var(--mm-ink-subtle)' }}>
                  No matching entries yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
                      {filteredTx.map((t) => (
                        <tr key={t.id}>
                          <td className="py-3 pr-3">
                            <p className="font-medium" style={{ color: 'var(--mm-ink)' }}>{t.title}</p>
                            <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                              {formatShortDate(t.date)}
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              {t.category}
                            </p>
                          </td>
                          <td
                            className="py-3 text-right font-mono-num font-medium whitespace-nowrap"
                            style={{ color: t.type === 'income' ? 'var(--mm-success)' : 'var(--mm-ink)' }}
                          >
                            {t.type === 'income' ? '+' : '-'}
                            {formatCurrency(t.amount, currency)}
                          </td>
                          <td className="py-3 pl-3 text-right w-10">
                            <button
                              type="button"
                              onClick={() => store.deleteTransaction(t.id)}
                              className="p-1.5 rounded-lg cursor-pointer hover:opacity-70"
                              style={{ color: 'var(--mm-ink-subtle)' }}
                              aria-label="Delete entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Right: Category Spending Bars */}
          <section className="lg:col-span-4 mm-surface rounded-[28px] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Monthly categories
            </h2>
            <div className="space-y-4">
              {EXPENSE_CATEGORIES.map((cat) => {
                const spent = categoryTotals[cat] || 0;
                const limit = state.preferences.categoryLimits[cat] || 200;
                const pct = Math.min(100, Math.round((spent / Math.max(1, limit)) * 100));
                const over = spent > limit;
                return (
                  <div key={cat}>
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="font-medium" style={{ color: 'var(--mm-ink)' }}>{cat}</span>
                      <span className="font-mono-num" style={{ color: over ? 'var(--mm-warning)' : 'var(--mm-ink-muted)' }}>
                        {formatCurrency(spent, currency)} / {formatCurrency(limit, currency)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full mm-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: over ? 'var(--mm-warning)' : 'var(--mm-accent)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {tab === 'impulse' && (
        <div className="space-y-5">
          <div className="mm-surface rounded-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                24–72 hour Impulse Pause room
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--mm-ink-muted)' }}>
                Park tempting buys here first. No restriction — just a gentle pause before spending.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs" style={{ color: 'var(--mm-ink-subtle)' }}>Saved by letting go</p>
              <p className="font-mono-num text-xl font-semibold" style={{ color: 'var(--mm-success)' }}>
                {formatCurrency(savedFromImpulse, currency)}
              </p>
            </div>
          </div>

          <form onSubmit={handleAddImpulse} className="mm-surface rounded-[28px] p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                value={impTitle}
                onChange={(e) => setImpTitle(e.target.value)}
                placeholder="Item you feel tempted to buy..."
                className="mm-input sm:col-span-4 min-h-[42px] px-3.5 rounded-xl text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={impPrice}
                onChange={(e) => setImpPrice(e.target.value)}
                placeholder={`Price (${currency})`}
                className="mm-input sm:col-span-2 min-h-[42px] px-3.5 rounded-xl text-sm font-mono-num"
              />
              <input
                type="text"
                value={impReason}
                onChange={(e) => setImpReason(e.target.value)}
                placeholder="Why does it appeal right now?"
                className="mm-input sm:col-span-4 min-h-[42px] px-3.5 rounded-xl text-sm"
              />
              <select
                value={impHours}
                onChange={(e) => setImpHours(Number(e.target.value) as 24 | 48 | 72)}
                className="mm-input sm:col-span-2 min-h-[42px] px-2.5 rounded-xl text-xs"
              >
                <option value={24}>Pause 24h</option>
                <option value={48}>Pause 48h</option>
                <option value={72}>Pause 72h</option>
              </select>
            </div>
            <button
              type="submit"
              className="mm-btn-primary px-5 py-2.5 rounded-full text-sm font-medium cursor-pointer"
            >
              Park for later
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.impulseList.length === 0 ? (
              <p className="text-sm py-4" style={{ color: 'var(--mm-ink-subtle)' }}>
                Nothing waiting in the pause room.
              </p>
            ) : (
              state.impulseList.map((item) => {
                const elapsedHours = Math.floor(
                  (Date.now() - new Date(item.addedAt).getTime()) / (1000 * 60 * 60)
                );
                const ready = elapsedHours >= item.cooldownHours;
                const hoursLeft = Math.max(0, item.cooldownHours - elapsedHours);
                return (
                  <div key={item.id} className="mm-surface rounded-[28px] p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                          {item.title}
                        </h3>
                        <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
                          {formatCurrency(item.price, currency)}
                        </span>
                      </div>
                      <p className="text-xs mt-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
                        {item.reason}
                      </p>
                      <p className="text-xs mt-2 inline-flex items-center gap-1 tabular-nums" style={{ color: item.status === 'released' ? 'var(--mm-success)' : ready ? 'var(--mm-accent)' : 'var(--mm-ink-subtle)' }}>
                        <Clock className="w-3.5 h-3.5" />
                        {item.status === 'waiting'
                          ? ready
                            ? 'Cooldown complete — still want it?'
                            : `${hoursLeft}h remaining in pause`
                          : item.status === 'released'
                            ? 'Let go — money kept'
                            : 'Mindfully bought'}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      {item.status === 'waiting' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              store.resolveImpulse(item.id, 'released');
                              onNotify(`Nice pause — kept ${formatCurrency(item.price, currency)}.`);
                            }}
                            className="mm-btn-primary flex-1 py-2 rounded-full text-xs font-medium cursor-pointer"
                          >
                            Let it go
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              store.resolveImpulse(item.id, 'bought');
                              onNotify(`Logged "${item.title}" in expenses.`);
                            }}
                            className="mm-btn-secondary flex-1 py-2 rounded-full text-xs font-medium cursor-pointer"
                          >
                            Buy &amp; log
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => store.deleteImpulse(item.id)}
                        className="p-2 rounded-xl mm-muted cursor-pointer hover:opacity-75"
                        style={{ color: 'var(--mm-ink-subtle)' }}
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'goals' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.savingsGoals.map((g, idx) => (
              <LiquidGlassCard
                key={g.id}
                tint={idx % 2 === 0 ? 'sky' : 'sage'}
                className="rounded-[28px] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <SavingsLiquidJar
                    title={g.title}
                    saved={g.saved}
                    target={g.target}
                    currency={currency}
                    color={idx % 2 === 0 ? '#3E82D6' : '#3C8E60'}
                  />
                  <button
                    type="button"
                    onClick={() => store.deleteSavingsGoal(g.id)}
                    className="p-1.5 rounded-lg cursor-pointer hover:opacity-70"
                    style={{ color: 'var(--mm-ink-subtle)' }}
                    aria-label="Delete savings goal"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {[25, 100].map((amt) => (
                    <LiquidButton
                      key={amt}
                      type="button"
                      variant="secondary"
                      onClick={() => store.contributeSavings(g.id, amt)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-medium font-mono-num cursor-pointer"
                    >
                      +{formatCurrency(amt, currency)}
                    </LiquidButton>
                  ))}
                </div>
              </LiquidGlassCard>
            ))}
          </div>

          <form onSubmit={handleAddGoal} className="mm-surface rounded-[28px] p-5 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="New savings jar..."
              className="mm-input flex-1 min-h-[42px] px-3.5 rounded-xl text-sm"
            />
            <input
              type="number"
              min="1"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder={`Target (${currency})`}
              className="mm-input sm:w-40 min-h-[42px] px-3.5 rounded-xl text-sm font-mono-num"
            />
            <LiquidButton
              type="submit"
              variant="primary"
              className="min-h-[42px] px-5 rounded-full text-sm font-medium cursor-pointer"
            >
              Add jar
            </LiquidButton>
          </form>
        </div>
      )}

      {tab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Subscription Audit */}
          <LiquidGlassCard className="rounded-[28px] p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                  Subscription audit
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                  Would you sign up again today?
                </p>
              </div>
              <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--mm-accent)' }}>
                {formatCurrency(
                  state.subscriptions
                    .filter((s) => s.status === 'active')
                    .reduce((sum, s) => sum + (s.cycle === 'yearly' ? s.amount / 12 : s.amount), 0),
                  currency
                )}
                /mo
              </span>
            </div>

            <ul className="space-y-2.5">
              {state.subscriptions.map((s) => (
                <li key={s.id} className="rounded-[18px] mm-muted p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--mm-ink)' }}>
                      {s.name}
                    </p>
                    <p className="text-xs font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                      {formatCurrency(s.amount, currency)} / {s.cycle === 'yearly' ? 'yr' : 'mo'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        store.updateSubscription(s.id, {
                          status:
                            s.status === 'active'
                              ? 'pause'
                              : s.status === 'pause'
                                ? 'cancelled'
                                : 'active',
                        })
                      }
                      className="px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor:
                          s.status === 'active'
                            ? 'var(--mm-success-soft)'
                            : s.status === 'pause'
                              ? 'var(--mm-warning-soft)'
                              : 'var(--mm-danger-soft)',
                        color:
                          s.status === 'active'
                            ? 'var(--mm-success)'
                            : s.status === 'pause'
                              ? 'var(--mm-warning)'
                              : 'var(--mm-danger)',
                      }}
                    >
                      {s.status === 'active' ? 'Active' : s.status === 'pause' ? 'Pause' : 'Cancelled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => store.deleteSubscription(s.id)}
                      className="p-1.5 rounded-lg cursor-pointer opacity-60 hover:opacity-100"
                      aria-label="Delete subscription"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = parseFloat(subAmount);
                if (!subName.trim() || isNaN(amt) || amt <= 0) return;
                store.addSubscription({
                  name: subName.trim(),
                  amount: amt,
                  cycle: 'monthly',
                  status: 'active',
                  usedRecently: true,
                });
                setSubName('');
                setSubAmount('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Subscription..."
                className="mm-input flex-1 min-h-[40px] px-3 rounded-xl text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={subAmount}
                onChange={(e) => setSubAmount(e.target.value)}
                placeholder={currency}
                className="mm-input w-20 min-h-[40px] px-2.5 rounded-xl text-xs font-mono-num"
              />
              <LiquidButton type="submit" variant="primary" className="px-4 rounded-full text-xs font-medium cursor-pointer">
                Add
              </LiquidButton>
            </form>
          </LiquidGlassCard>

          {/* Right: ADHD Tax & Debt Payoff */}
          <div className="space-y-5">
            <LiquidGlassCard tint="rose" className="rounded-[28px] p-5 sm:p-6 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                    ADHD tax awareness
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                    Spot patterns kindly — zero blame.
                  </p>
                </div>
                <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--mm-sub-rose-ink)' }}>
                  {formatCurrency(state.adhdTax.reduce((s, t) => s + t.amount, 0), currency)}
                </span>
              </div>
              <ul className="space-y-2">
                {state.adhdTax.map((item) => (
                  <li key={item.id} className="rounded-[16px] bg-white/50 dark:bg-black/20 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium truncate" style={{ color: 'var(--mm-ink)' }}>{item.title}</p>
                      <p style={{ color: 'var(--mm-ink-subtle)' }}>{item.reason}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num font-semibold" style={{ color: 'var(--mm-ink)' }}>
                        {formatCurrency(item.amount, currency)}
                      </span>
                      <button type="button" onClick={() => store.deleteAdhdTax(item.id)} className="opacity-60 hover:opacity-100 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = parseFloat(taxAmount);
                  if (!taxTitle.trim() || isNaN(amt) || amt <= 0) return;
                  store.addAdhdTax({
                    title: taxTitle.trim(),
                    amount: amt,
                    reason: taxReason.trim() || 'Reminder to automate next time',
                    date: todayKey(),
                  });
                  setTaxTitle('');
                  setTaxAmount('');
                  setTaxReason('');
                }}
                className="grid grid-cols-12 gap-2"
              >
                <input
                  type="text"
                  value={taxTitle}
                  onChange={(e) => setTaxTitle(e.target.value)}
                  placeholder="Late fee, duplicate..."
                  className="mm-input col-span-5 min-h-[38px] px-3 rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={taxReason}
                  onChange={(e) => setTaxReason(e.target.value)}
                  placeholder="Why?"
                  className="mm-input col-span-3 min-h-[38px] px-2.5 rounded-xl text-xs"
                />
                <input
                  type="number"
                  step="0.01"
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(e.target.value)}
                  placeholder={currency}
                  className="mm-input col-span-2 min-h-[38px] px-2 rounded-xl text-xs font-mono-num"
                />
                <LiquidButton type="submit" variant="secondary" className="col-span-2 rounded-full text-xs font-medium cursor-pointer">
                  Log
                </LiquidButton>
              </form>
            </LiquidGlassCard>

            <LiquidGlassCard tint="lavender" className="rounded-[28px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                  Debt-free plan
                </h2>
                <div className="mm-segmented-track p-0.5 rounded-full inline-flex text-[11px]">
                  {(['snowball', 'avalanche'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayoffStrategy(m)}
                      className="px-2.5 py-1 rounded-full font-medium capitalize cursor-pointer"
                      style={{
                        backgroundColor: payoffStrategy === m ? 'rgba(255,255,255,0.85)' : 'transparent',
                        color: payoffStrategy === m ? '#1A2030' : 'var(--mm-ink-muted)',
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs" style={{ color: 'var(--mm-ink-muted)' }}>
                {payoffStrategy === 'snowball'
                  ? 'Pay smallest balance first for quick dopamine wins.'
                  : 'Pay highest APR first to save the most interest.'}
              </p>
              <div className="space-y-2">
                {[...state.debts]
                  .sort((a, b) => (payoffStrategy === 'snowball' ? a.balance - b.balance : b.apr - a.apr))
                  .map((d, i) => {
                    const estMonths = Math.max(1, Math.ceil(d.balance / Math.max(10, d.minPayment)));
                    return (
                      <div key={d.id} className="rounded-[16px] bg-white/50 dark:bg-black/20 p-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold" style={{ color: 'var(--mm-ink)' }}>
                            {i + 1}. {d.name}
                          </p>
                          <p className="font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                            {d.apr}% APR · min {formatCurrency(d.minPayment, currency)}/mo
                          </p>
                        </div>
                        <div className="text-right font-mono-num">
                          <p className="font-semibold" style={{ color: 'var(--mm-ink)' }}>
                            {formatCurrency(d.balance, currency)}
                          </p>
                          <p style={{ color: 'var(--mm-sub-lavender-ink)' }}>~{estMonths} mo</p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </LiquidGlassCard>
          </div>
        </div>
      )}
      </LiquidTabPanel>
    </div>
  );
}
