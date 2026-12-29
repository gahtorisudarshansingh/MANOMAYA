import { useMemo, useState } from 'react';
import { Archive, ArrowUpRight, Heart, Pin, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import {
  LiquidButton,
  LiquidGlassCard,
  LiquidModal,
  LiquidSegmentedControl,
  LiquidTabPanel,
} from '../liquid/LiquidGlass';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { DopamineSection, DumpTag } from '../../types/planner';
import { todayKey } from '../../utils/dates';

interface Props {
  store: PlannerStore;
  onNotify: (msg: string) => void;
}

const TAGS: DumpTag[] = ['Idea', 'Task', 'Worry', 'Someday', 'Link'];
const MENU_SECTIONS: { id: DopamineSection; title: string; subtitle: string }[] = [
  { id: 'starter', title: 'Starters', subtitle: '2–5 min quick sparks to break inertia' },
  { id: 'main', title: 'Mains', subtitle: '15–45 min restoring activities' },
  { id: 'side', title: 'Sides', subtitle: 'Pair with boring chores or admin' },
  { id: 'dessert', title: 'Desserts', subtitle: 'Mindful treats to enjoy guilt-free' },
];

export function BrainDumpView({ store, onNotify }: Props) {
  const { state } = store;
  const [tab, setTab] = useState<'dump' | 'dopamine' | 'gratitude'>('dump');

  // Brain dump state
  const [draft, setDraft] = useState('');
  const [tag, setTag] = useState<DumpTag>('Idea');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  // Dopamine form state
  const [dpTitle, setDpTitle] = useState('');
  const [dpSection, setDpSection] = useState<DopamineSection>('starter');
  const [dpMinutes, setDpMinutes] = useState(5);

  // Gratitude & Triggers state
  const [gratText, setGratText] = useState('');
  const [jarMemory, setJarMemory] = useState<string | null>(null);
  const [trgInput, setTrgInput] = useState('');
  const [copingInput, setCopingInput] = useState('');

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.brainDump
      .filter((item) => item.archived === showArchived)
      .filter((item) => filterTag === 'all' || item.tag === filterTag)
      .filter((item) => !q || item.text.toLowerCase().includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
  }, [state.brainDump, showArchived, filterTag, query]);

  const handleDump = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    store.addDumpItem({ text: cleaned, tag });
    setDraft('');
  };

  const handleAddDopamine = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = dpTitle.trim();
    if (!cleaned) return;
    store.addDopamineItem({ title: cleaned, section: dpSection, minutes: dpMinutes });
    setDpTitle('');
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      <SectionHeroBanner
        imageSrc="/src/assets/images/mindful_glass_objects_1798536302755.jpg"
        imageAlt="Calm sculptural frosted glass spheres on pale alabaster surface"
        kicker="Zero-friction inbox"
        title="Brain dump & dopamine menu"
        subtitle="Empty mental clutter safely, then turn only the keepers into tasks."
      >
        <LiquidSegmentedControl
          layoutId="dump-tab-droplet"
          variant="hero"
          size="sm"
          value={tab}
          onChange={(v) => setTab(v)}
          options={[
            { value: 'dump', label: `Dump (${state.brainDump.filter((b) => !b.archived).length})` },
            { value: 'dopamine', label: 'Dopamine menu' },
            { value: 'gratitude', label: 'Gratitude & Coping' },
          ]}
        />
      </SectionHeroBanner>

      <LiquidTabPanel activeKey={tab}>
      {tab === 'dump' && (
        <div className="space-y-5">
          {/* Zero-friction capture box */}
          <form onSubmit={handleDump} className="mm-surface rounded-[28px] p-5 space-y-3">
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write everything swirling in your mind — messy, unedited, zero judgment..."
              className="mm-input w-full p-4 rounded-xl text-sm resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(t)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: tag === t ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                      color: tag === t ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="mm-btn-primary px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Unload thought</span>
              </button>
            </div>
          </form>

          {/* Search & filter row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--mm-ink-subtle)' }} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search thoughts..."
                className="mm-input w-full min-h-[40px] pl-10 pr-3.5 rounded-xl text-sm"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                className="mm-input min-h-[40px] px-3 rounded-xl text-xs"
              >
                <option value="all">All tags</option>
                {TAGS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="mm-btn-secondary min-h-[40px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>{showArchived ? 'Show active' : 'Archived'}</span>
              </button>
            </div>
          </div>

          {/* Entries */}
          {visibleItems.length === 0 ? (
            <div className="mm-surface-flat rounded-[26px] py-10 text-center">
              <p className="text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
                {showArchived ? 'No archived thoughts yet.' : 'Your mind is clear here.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleItems.map((item) => (
                <article key={item.id} className="mm-surface rounded-[28px] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-2" style={{ color: 'var(--mm-ink-subtle)' }}>
                      <span>
                        {item.tag}
                        {item.pinned ? ' · Pinned' : ''}
                      </span>
                      <span className="tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--mm-ink)' }}>
                      {item.text}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--mm-border)' }}>
                    {!item.archived ? (
                      <button
                        type="button"
                        onClick={() => {
                          store.convertDumpToTask(item.id, todayKey());
                          onNotify('Moved to Today as a calm task.');
                        }}
                        className="text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:opacity-75"
                        style={{ color: 'var(--mm-accent)' }}
                      >
                        <span>Send to Today</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => store.updateDumpItem(item.id, { archived: false })}
                        className="text-xs font-medium cursor-pointer"
                        style={{ color: 'var(--mm-accent)' }}
                      >
                        Restore
                      </button>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => store.updateDumpItem(item.id, { pinned: !item.pinned })}
                        className="p-2 rounded-lg cursor-pointer hover:opacity-75"
                        style={{ color: item.pinned ? 'var(--mm-accent)' : 'var(--mm-ink-subtle)' }}
                        aria-label="Pin thought"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteDumpItem(item.id)}
                        className="p-2 rounded-lg cursor-pointer hover:opacity-75"
                        style={{ color: 'var(--mm-ink-subtle)' }}
                        aria-label="Delete thought"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'dopamine' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MENU_SECTIONS.map((sec) => {
              const items = state.dopamineMenu.filter((d) => d.section === sec.id);
              return (
                <section key={sec.id} className="mm-surface rounded-[28px] p-5 sm:p-6">
                  <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                    {sec.title}
                  </h2>
                  <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--mm-ink-muted)' }}>
                    {sec.subtitle}
                  </p>
                  <ul className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
                    {items.map((item) => (
                      <li key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm" style={{ color: 'var(--mm-ink)' }}>{item.title}</p>
                          {item.note && (
                            <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-subtle)' }}>{item.note}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                            {item.minutes}m
                          </span>
                          <button
                            type="button"
                            onClick={() => store.deleteDopamineItem(item.id)}
                            className="p-1 rounded-md cursor-pointer hover:opacity-70"
                            style={{ color: 'var(--mm-ink-subtle)' }}
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          <form onSubmit={handleAddDopamine} className="mm-surface rounded-[28px] p-5 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={dpTitle}
              onChange={(e) => setDpTitle(e.target.value)}
              placeholder="Add a healthy spark or comfort activity..."
              className="mm-input flex-1 min-h-[42px] px-3.5 rounded-xl text-sm"
            />
            <select
              value={dpSection}
              onChange={(e) => setDpSection(e.target.value as DopamineSection)}
              className="mm-input sm:w-36 min-h-[42px] px-3 rounded-xl text-xs"
            >
              {MENU_SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={120}
              value={dpMinutes}
              onChange={(e) => setDpMinutes(Number(e.target.value))}
              className="mm-input sm:w-24 min-h-[42px] px-3 rounded-xl text-sm tabular-nums"
              aria-label="Minutes"
            />
            <LiquidButton
              type="submit"
              variant="primary"
              className="min-h-[42px] px-5 rounded-full text-sm font-medium cursor-pointer"
            >
              Add to menu
            </LiquidButton>
          </form>
        </div>
      )}

      {tab === 'gratitude' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Gratitude Wall & Shake the Jar */}
          <LiquidGlassCard tint="amber" className="rounded-[28px] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                  Gratitude jar
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                  Save tiny good moments for foggy afternoons.
                </p>
              </div>
              <LiquidButton
                variant="secondary"
                onClick={() => {
                  if (state.gratitude.length === 0) return;
                  const pick = state.gratitude[Math.floor(Math.random() * state.gratitude.length)];
                  setJarMemory(pick.text);
                }}
                className="px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Shake jar</span>
              </LiquidButton>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gratText.trim()) return;
                store.addGratitude({ text: gratText.trim(), date: todayKey() });
                setGratText('');
                onNotify('Tucked safely into your gratitude jar.');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={gratText}
                onChange={(e) => setGratText(e.target.value)}
                placeholder="One small good thing today..."
                className="mm-input flex-1 min-h-[42px] px-3.5 rounded-full text-sm"
              />
              <LiquidButton type="submit" variant="primary" className="px-4 rounded-full text-xs font-medium cursor-pointer">
                Add
              </LiquidButton>
            </form>

            <div className="space-y-2.5">
              {state.gratitude.map((g) => (
                <div key={g.id} className="rounded-[18px] bg-white/55 dark:bg-black/20 p-3.5 flex items-start justify-between gap-2 text-sm">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Heart className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--mm-sub-amber-ink)' }} />
                    <p style={{ color: 'var(--mm-ink)' }}>{g.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.deleteGratitude(g.id)}
                    className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                    aria-label="Delete gratitude note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </LiquidGlassCard>

          {/* Triggers & Coping Patterns */}
          <LiquidGlassCard tint="lavender" className="rounded-[28px] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Triggers &amp; what helped
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                Notice patterns gently so future-you has a soft landing.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!trgInput.trim() || !copingInput.trim()) return;
                store.addTrigger({
                  trigger: trgInput.trim(),
                  coping: copingInput.trim(),
                  helped: true,
                  date: todayKey(),
                });
                setTrgInput('');
                setCopingInput('');
              }}
              className="space-y-2"
            >
              <input
                type="text"
                value={trgInput}
                onChange={(e) => setTrgInput(e.target.value)}
                placeholder="What drained or triggered you?"
                className="mm-input w-full min-h-[40px] px-3.5 rounded-xl text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={copingInput}
                  onChange={(e) => setCopingInput(e.target.value)}
                  placeholder="What helped soften it?"
                  className="mm-input flex-1 min-h-[40px] px-3.5 rounded-xl text-xs"
                />
                <LiquidButton type="submit" variant="primary" className="px-4 rounded-full text-xs font-medium cursor-pointer">
                  Save
                </LiquidButton>
              </div>
            </form>

            <div className="space-y-2.5">
              {state.triggers.map((t) => (
                <div key={t.id} className="rounded-[18px] bg-white/55 dark:bg-black/20 p-3.5 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold" style={{ color: 'var(--mm-sub-lavender-ink)' }}>{t.trigger}</p>
                    <p className="mt-1" style={{ color: 'var(--mm-ink)' }}>{t.coping}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.deleteTrigger(t.id)}
                    className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                    aria-label="Delete trigger log"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </LiquidGlassCard>
        </div>
      )}
      </LiquidTabPanel>

      {/* Random Gratitude Memory Liquid Modal */}
      <LiquidModal
        open={Boolean(jarMemory)}
        onClose={() => setJarMemory(null)}
        maxWidthClass="max-w-sm"
        ariaLabel="Gratitude memory"
      >
        <div className="p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center mm-glass-amber">
            <Heart className="w-6 h-6" style={{ color: 'var(--mm-sub-amber-ink)' }} />
          </div>
          <p className="text-xs font-medium" style={{ color: 'var(--mm-sub-amber-ink)' }}>
            From your gratitude jar
          </p>
          <p className="font-display text-lg font-semibold leading-snug" style={{ color: 'var(--mm-ink)' }}>
            &ldquo;{jarMemory}&rdquo;
          </p>
          <LiquidButton
            variant="primary"
            onClick={() => setJarMemory(null)}
            className="w-full py-2.5 rounded-full text-sm font-medium cursor-pointer"
          >
            Keep this close
          </LiquidButton>
        </div>
      </LiquidModal>
    </div>
  );
}
