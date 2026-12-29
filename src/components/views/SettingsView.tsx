import { useRef, useState } from 'react';
import { Check, Download, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { APP_VERSION, CHANGELOG_ITEMS, THEMES } from '../../data/seedData';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { TextScale } from '../../types/planner';
import { LiquidSegmentedControl } from '../liquid/LiquidGlass';
import { PWAInstallButton } from '../PWAInstallButton';

interface Props {
  store: PlannerStore;
  onNotify: (msg: string) => void;
}

export function SettingsView({ store, onNotify }: Props) {
  const { state } = store;
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = store.importJson(text);
    onNotify(ok ? 'Backup restored safely.' : 'Could not read that backup file.');
    e.target.value = '';
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
      window.setTimeout(() => {
        setCheckingUpdate(false);
        onNotify(`You are on the latest Steady build (${APP_VERSION}). Free updates apply automatically.`);
      }, 650);
    } catch {
      setCheckingUpdate(false);
      onNotify('Offline right now — updates will check quietly when you reconnect.');
    }
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: 'var(--mm-ink)' }}>
          Preferences &amp; offline app
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--mm-ink-muted)' }}>
          Personalize themes, install on every device, back up locally, and receive free updates automatically.
        </p>
      </div>

      {/* Install on Mobile / Tablet / Desktop Banner */}
      <section className="mm-surface rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-5 relative min-h-[190px]">
          <img
            src="/src/assets/images/calm_workspace_1798535639717.jpg"
            alt="Minimalist tablet and phone side by side on calm desk"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--mm-accent)' }}>
              Steady for every screen
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold mt-1 text-balance" style={{ color: 'var(--mm-ink)' }}>
              Download once. Works offline everywhere.
            </h2>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--mm-ink-muted)' }}>
              Install Steady on iPhone, iPad, Android, Mac, or Windows. Your data stays private on your device and future updates appear automatically without redownloading.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <PWAInstallButton variant="primary" label="Download / Install App" />
            <button
              type="button"
              onClick={handleCheckUpdate}
              className="mm-btn-secondary px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
              <span>{checkingUpdate ? 'Checking...' : 'Check for updates'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Themes Picker */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold mb-1" style={{ color: 'var(--mm-ink)' }}>
          Visual themes
        </h2>
        <p className="text-xs mb-4" style={{ color: 'var(--mm-ink-muted)' }}>
          Six calm palettes crafted for daylight clarity or evening low-stimulation.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {THEMES.map((t) => {
            const active = state.preferences.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => store.setTheme(t.id)}
                className="p-4 rounded-2xl border text-left cursor-pointer transition-colors flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: active ? 'var(--mm-accent-soft)' : 'var(--mm-surface)',
                  borderColor: active ? 'var(--mm-accent)' : 'var(--mm-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center -space-x-1.5">
                    {t.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {active && <Check className="w-4 h-4" style={{ color: 'var(--mm-accent)' }} />}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
                    {t.name}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                    {t.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Personalization & Sensory Accessibility */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
          Personal &amp; sensory comfort
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Your name (optional greeting)
            </label>
            <input
              type="text"
              value={state.preferences.name}
              onChange={(e) => store.updatePreferences({ name: e.target.value })}
              placeholder="e.g. Aanya"
              className="mm-input w-full min-h-[42px] px-3.5 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Preferred currency
            </label>
            <select
              value={state.preferences.currency}
              onChange={(e) => store.updatePreferences({ currency: e.target.value as '$' | '₹' | '€' | '£' | '¥' })}
              className="mm-input w-full min-h-[42px] px-3 rounded-xl text-sm"
            >
              <option value="$">USD ($)</option>
              <option value="₹">INR (₹)</option>
              <option value="€">EUR (€)</option>
              <option value="£">GBP (£)</option>
              <option value="¥">JPY (¥)</option>
            </select>
          </div>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
          <div className="py-3 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--mm-ink)' }}>
                Text size
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                Adjust reading comfort across the entire planner.
              </p>
            </div>
            <LiquidSegmentedControl<TextScale>
              layoutId="settings-text-scale"
              size="sm"
              value={state.preferences.textScale || 'md'}
              onChange={(textScale) => store.updatePreferences({ textScale })}
              options={[
                { value: 'sm', label: 'S' },
                { value: 'md', label: 'M' },
                { value: 'lg', label: 'L' },
                { value: 'xl', label: 'XL' },
              ]}
            />
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--mm-ink)' }}>
                Reading comfort spacing
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                Slightly wider letter and line spacing for easier scanning.
              </p>
            </div>
            <button
              type="button"
              onClick={() => store.updatePreferences({ readingComfort: !state.preferences.readingComfort })}
              className="px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: state.preferences.readingComfort ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                color: state.preferences.readingComfort ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
              }}
            >
              {state.preferences.readingComfort ? 'On' : 'Off'}
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--mm-ink)' }}>
                Reduced motion
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                Minimizes animations across screens for sensory calm.
              </p>
            </div>
            <button
              type="button"
              onClick={() => store.updatePreferences({ reducedMotion: !state.preferences.reducedMotion })}
              className="px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: state.preferences.reducedMotion ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                color: state.preferences.reducedMotion ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
              }}
            >
              {state.preferences.reducedMotion ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </section>

      {/* Offline Data Vault */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
            Offline data backup
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
            Everything is stored locally on this device. Export anytime to move between phone and laptop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              store.exportJson();
              onNotify('Backup file downloaded.');
            }}
            className="mm-btn-secondary px-4 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export backup (.json)</span>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mm-btn-secondary px-4 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Import backup</span>
          </button>

          <button
            type="button"
            onClick={() => {
              store.restoreSampleData();
              onNotify('Sample template data restored.');
            }}
            className="mm-btn-secondary px-4 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Load sample data</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
              style={{ color: 'var(--mm-danger)', backgroundColor: 'var(--mm-danger-soft)' }}
            >
              Start blank
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  store.resetToFresh();
                  setConfirmClear(false);
                  onNotify('Cleared entries. Enjoy your blank canvas.');
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer text-white"
                style={{ backgroundColor: 'var(--mm-danger)' }}
              >
                Confirm blank reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="mm-btn-secondary px-3 py-2.5 rounded-full text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Free Automatic Updates Changelog */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
            What&apos;s new in Steady
          </h2>
          <span className="text-xs font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
            Release {APP_VERSION}
          </span>
        </div>

        <div className="space-y-5 divide-y" style={{ borderColor: 'var(--mm-border-subtle)' }}>
          {CHANGELOG_ITEMS.map((entry, idx) => (
            <div key={entry.version} className={idx > 0 ? 'pt-4' : ''}>
              <p className="text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
                {entry.version}
                <span className="mx-2 font-normal" aria-hidden="true" style={{ color: 'var(--mm-ink-subtle)' }}>·</span>
                <span className="font-normal text-xs" style={{ color: 'var(--mm-ink-muted)' }}>{entry.date}</span>
              </p>
              <ul className="mt-2 space-y-1 text-sm list-disc pl-5" style={{ color: 'var(--mm-ink-muted)' }}>
                {entry.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t flex items-center justify-center gap-2.5" style={{ borderColor: 'var(--mm-border-subtle)' }}>
          <img src="/icon.svg" alt="Manomaya" className="w-6 h-6 rounded-[7px]" />
          <span className="text-xs font-medium" style={{ color: 'var(--mm-ink-subtle)' }}>
            Designed and made by Manomaya
          </span>
        </div>
      </section>
    </div>
  );
}
