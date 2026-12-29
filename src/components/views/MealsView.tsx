import { useMemo, useState } from 'react';
import { Check, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import { NutritionArcGauge } from '../charts/Infographics';
import {
  LiquidGlassCard,
  LiquidSegmentedControl,
  LiquidTabPanel,
} from '../liquid/LiquidGlass';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { GroceryAisle, MealSlot } from '../../types/planner';
import { formatDayNumber, formatWeekdayShort, getWeekDates, todayKey } from '../../utils/dates';

interface Props {
  store: PlannerStore;
  onNotify: (msg: string) => void;
}

const SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack' },
];

const AISLES: GroceryAisle[] = ['Produce', 'Pantry', 'Protein', 'Dairy & Cold', 'Comfort & Other'];

export function MealsView({ store, onNotify }: Props) {
  const { state } = store;
  const today = todayKey();
  const weekDays = useMemo(() => getWeekDates(today), [today]);
  const [selectedDay, setSelectedDay] = useState(today);
  const [tab, setTab] = useState<'plan' | 'safe' | 'grocery'>('plan');

  // Meal form
  const [slot, setSlot] = useState<MealSlot>('dinner');
  const [mealTitle, setMealTitle] = useState('');
  const [effort, setEffort] = useState<'low' | 'medium' | 'cook'>('low');
  const [ingredientsText, setIngredientsText] = useState('');

  // Safe food form
  const [safeTitle, setSafeTitle] = useState('');
  const [safePrep, setSafePrep] = useState(5);
  const [safeNote, setSafeNote] = useState('');

  // Grocery form
  const [groceryName, setGroceryName] = useState('');
  const [groceryQty, setGroceryQty] = useState('');
  const [aisle, setAisle] = useState<GroceryAisle>('Produce');

  const dayMeals = state.meals.filter((m) => m.date === selectedDay);

  const handleAddMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = mealTitle.trim();
    if (!cleaned) return;
    const ingredients = ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    store.addMeal({
      date: selectedDay,
      slot,
      title: cleaned,
      effort,
      ingredients: ingredients.length ? ingredients : undefined,
    });
    setMealTitle('');
    setIngredientsText('');
  };

  const sendIngredientsToGrocery = (items: string[]) => {
    items.forEach((item) => store.addGrocery({ name: item, aisle: 'Pantry' }));
    onNotify(`Added ${items.length} item${items.length > 1 ? 's' : ''} to Grocery List.`);
  };

  const handleAddSafeFood = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = safeTitle.trim();
    if (!cleaned) return;
    store.addSafeFood({
      title: cleaned,
      prepMinutes: safePrep,
      note: safeNote.trim() || 'Predictable low-effort meal.',
      ingredients: [],
    });
    setSafeTitle('');
    setSafeNote('');
  };

  const handleAddGrocery = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = groceryName.trim();
    if (!cleaned) return;
    store.addGrocery({ name: cleaned, aisle, qty: groceryQty.trim() || undefined });
    setGroceryName('');
    setGroceryQty('');
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      <SectionHeroBanner
        imageSrc="/src/assets/images/meals_aesthetic_brunch_1798536299376.jpg"
        imageAlt="Minimalist ceramic bowl of berries and yogurt beside avocado toast and warm tea"
        kicker="Nourish without pressure"
        title="Meals & groceries"
        subtitle="Fed is best — plan easy meals, keep safe foods handy, and sync groceries offline."
      >
        <LiquidSegmentedControl
          layoutId="meals-tab-droplet"
          variant="hero"
          size="sm"
          value={tab}
          onChange={(v) => setTab(v)}
          options={[
            { value: 'plan', label: 'Meal plan' },
            { value: 'safe', label: 'Safe foods' },
            { value: 'grocery', label: `Groceries (${state.groceries.filter((g) => !g.checked).length})` },
          ]}
        />
      </SectionHeroBanner>

      <LiquidTabPanel activeKey={tab}>
      {tab === 'plan' && (
        <div className="space-y-5">
          {/* Daily Nutrition Semi-Circle Arc Gauge */}
          <LiquidGlassCard className="rounded-[28px] p-5 sm:p-6">
            <div className="mb-3">
              <p className="text-[11px] font-medium" style={{ color: 'var(--mm-ink-subtle)' }}>
                ESTIMATED DAILY NOURISHMENT
              </p>
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Nutrition snapshot ({dayMeals.length} meal{dayMeals.length === 1 ? '' : 's'} planned)
              </h2>
            </div>
            <NutritionArcGauge
              calories={Math.min(2400, dayMeals.reduce((sum, m) => sum + (m.effort === 'cook' ? 560 : m.effort === 'medium' ? 440 : 320), 0))}
              goal={2000}
              protein={Math.min(120, dayMeals.length * 19)}
              carbs={Math.min(260, dayMeals.length * 46)}
              fat={Math.min(80, dayMeals.length * 14)}
            />
          </LiquidGlassCard>
          {/* Horizontal day picker */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {weekDays.map((d) => {
              const active = d === selectedDay;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className="px-4 py-2.5 min-w-[68px] rounded-xl text-center cursor-pointer transition-colors shrink-0 border"
                  style={{
                    backgroundColor: active ? 'var(--mm-accent)' : 'var(--mm-surface)',
                    borderColor: active ? 'var(--mm-accent)' : 'var(--mm-border)',
                    color: active ? 'var(--mm-accent-ink)' : 'var(--mm-ink)',
                  }}
                >
                  <div className="text-[11px] opacity-80">{formatWeekdayShort(d)}</div>
                  <div className="font-display text-sm font-semibold tabular-nums mt-0.5">{formatDayNumber(d)}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SLOTS.map((s) => {
              const meals = dayMeals.filter((m) => m.slot === s.id);
              return (
                <section key={s.id} className="mm-surface rounded-[28px] p-5">
                  <h2 className="font-display text-sm font-semibold mb-3" style={{ color: 'var(--mm-ink)' }}>
                    {s.label}
                  </h2>
                  {meals.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--mm-ink-subtle)' }}>
                      Open slot
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {meals.map((m) => (
                        <li key={m.id} className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium" style={{ color: 'var(--mm-ink)' }}>
                              {m.title}
                            </p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-subtle)' }}>
                              {m.effort === 'low' ? 'Low effort' : m.effort === 'medium' ? 'Medium' : 'Full cook'}
                              {m.ingredients?.length ? ` · ${m.ingredients.join(', ')}` : ''}
                            </p>
                            {m.ingredients && m.ingredients.length > 0 && (
                              <button
                                type="button"
                                onClick={() => sendIngredientsToGrocery(m.ingredients || [])}
                                className="text-[11px] font-medium mt-1.5 inline-flex items-center gap-1 cursor-pointer hover:opacity-75"
                                style={{ color: 'var(--mm-accent)' }}
                              >
                                <ShoppingBasket className="w-3 h-3" />
                                <span>Send to groceries</span>
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => store.deleteMeal(m.id)}
                            className="p-1.5 rounded-lg cursor-pointer hover:opacity-70"
                            style={{ color: 'var(--mm-ink-subtle)' }}
                            aria-label="Delete meal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>

          <form onSubmit={handleAddMeal} className="mm-surface rounded-[28px] p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Add meal for this day
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as MealSlot)}
                className="mm-input sm:col-span-2 min-h-[42px] px-3 rounded-xl text-xs"
              >
                {SLOTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <input
                type="text"
                value={mealTitle}
                onChange={(e) => setMealTitle(e.target.value)}
                placeholder="Meal idea..."
                className="mm-input sm:col-span-4 min-h-[42px] px-3.5 rounded-xl text-sm"
              />
              <input
                type="text"
                value={ingredientsText}
                onChange={(e) => setIngredientsText(e.target.value)}
                placeholder="Ingredients (comma separated)"
                className="mm-input sm:col-span-4 min-h-[42px] px-3.5 rounded-xl text-sm"
              />
              <select
                value={effort}
                onChange={(e) => setEffort(e.target.value as 'low' | 'medium' | 'cook')}
                className="mm-input sm:col-span-2 min-h-[42px] px-3 rounded-xl text-xs"
              >
                <option value="low">Low effort</option>
                <option value="medium">Medium</option>
                <option value="cook">Cook</option>
              </select>
            </div>
            <button
              type="submit"
              className="mm-btn-primary px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save meal</span>
            </button>
          </form>
        </div>
      )}

      {tab === 'safe' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {state.safeFoods.map((food) => (
              <section key={food.id} className="mm-surface rounded-[28px] p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                      {food.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => store.deleteSafeFood(food.id)}
                      className="p-1 rounded-lg cursor-pointer hover:opacity-70"
                      style={{ color: 'var(--mm-ink-subtle)' }}
                      aria-label="Delete safe food"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs tabular-nums mt-1" style={{ color: 'var(--mm-accent)' }}>
                    Ready in {food.prepMinutes} min
                  </p>
                  <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--mm-ink-muted)' }}>
                    {food.note}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    store.addMeal({
                      date: today,
                      slot: 'lunch',
                      title: food.title,
                      effort: 'low',
                      ingredients: food.ingredients,
                    });
                    onNotify(`Added "${food.title}" to today's meal plan.`);
                  }}
                  className="mm-btn-secondary w-full mt-4 py-2 rounded-full text-xs font-medium cursor-pointer"
                >
                  Use today
                </button>
              </section>
            ))}
          </div>

          <form onSubmit={handleAddSafeFood} className="mm-surface rounded-[28px] p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Add a zero-guilt safe food
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                value={safeTitle}
                onChange={(e) => setSafeTitle(e.target.value)}
                placeholder="Comfort meal or quick snack..."
                className="mm-input sm:col-span-5 min-h-[42px] px-3.5 rounded-xl text-sm"
              />
              <input
                type="text"
                value={safeNote}
                onChange={(e) => setSafeNote(e.target.value)}
                placeholder="Short note..."
                className="mm-input sm:col-span-5 min-h-[42px] px-3.5 rounded-xl text-sm"
              />
              <input
                type="number"
                min={1}
                max={60}
                value={safePrep}
                onChange={(e) => setSafePrep(Number(e.target.value))}
                className="mm-input sm:col-span-2 min-h-[42px] px-3 rounded-xl text-sm tabular-nums"
                aria-label="Prep minutes"
              />
            </div>
            <button
              type="submit"
              className="mm-btn-primary px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save safe food</span>
            </button>
          </form>
        </div>
      )}

      {tab === 'grocery' && (
        <div className="space-y-5">
          <form onSubmit={handleAddGrocery} className="mm-surface rounded-[28px] p-4 sm:p-5 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={groceryName}
              onChange={(e) => setGroceryName(e.target.value)}
              placeholder="Item name..."
              className="mm-input flex-1 min-h-[42px] px-3.5 rounded-xl text-sm"
            />
            <input
              type="text"
              value={groceryQty}
              onChange={(e) => setGroceryQty(e.target.value)}
              placeholder="Qty (optional)"
              className="mm-input sm:w-32 min-h-[42px] px-3 rounded-xl text-sm"
            />
            <select
              value={aisle}
              onChange={(e) => setAisle(e.target.value as GroceryAisle)}
              className="mm-input sm:w-40 min-h-[42px] px-3 rounded-xl text-xs"
            >
              {AISLES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <button
              type="submit"
              className="mm-btn-primary min-h-[42px] px-5 rounded-full text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Add item
            </button>
          </form>

          <section className="mm-surface rounded-[28px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Checklist by aisle
              </h2>
              {state.groceries.some((g) => g.checked) && (
                <button
                  type="button"
                  onClick={store.clearCheckedGroceries}
                  className="text-xs font-medium cursor-pointer hover:opacity-75"
                  style={{ color: 'var(--mm-accent)' }}
                >
                  Clear checked
                </button>
              )}
            </div>

            {state.groceries.length === 0 ? (
              <p className="text-sm py-4" style={{ color: 'var(--mm-ink-subtle)' }}>
                Your grocery list is empty.
              </p>
            ) : (
              <div className="space-y-5">
                {AISLES.map((group) => {
                  const items = state.groceries.filter((g) => g.aisle === group);
                  if (items.length === 0) return null;
                  return (
                    <div key={group}>
                      <h3 className="text-xs font-semibold mb-2" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {group}
                      </h3>
                      <ul className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
                        {items.map((item) => (
                          <li key={item.id} className="py-2.5 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => store.toggleGrocery(item.id)}
                              className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer"
                              style={{
                                backgroundColor: item.checked ? 'var(--mm-accent)' : 'transparent',
                                borderColor: item.checked ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                                color: item.checked ? 'var(--mm-accent-ink)' : 'transparent',
                              }}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <span
                              className="text-sm flex-1"
                              style={{
                                color: item.checked ? 'var(--mm-ink-subtle)' : 'var(--mm-ink)',
                                textDecoration: item.checked ? 'line-through' : 'none',
                              }}
                            >
                              {item.name}
                            </span>
                            {item.qty && (
                              <span className="text-xs tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                                {item.qty}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => store.deleteGrocery(item.id)}
                              className="p-1 rounded-md cursor-pointer hover:opacity-70"
                              style={{ color: 'var(--mm-ink-subtle)' }}
                              aria-label="Delete item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
      </LiquidTabPanel>
    </div>
  );
}
