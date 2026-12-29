import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { LIQUID_SPRING, LiquidButton } from './liquid/LiquidGlass';

export function UpdatePrompt() {
  const [dismissed, setDismissed] = useState(false);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        window.setInterval(() => {
          registration.update().catch(() => {});
        }, 30 * 60 * 1000);
      }
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    const t = window.setTimeout(() => setOfflineReady(false), 5000);
    return () => window.clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  const visible = !dismissed && (needRefresh || offlineReady);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.94 }}
          transition={LIQUID_SPRING}
          className="fixed bottom-24 md:bottom-6 right-4 z-50 max-w-sm mm-surface-modal rounded-[26px] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
                {needRefresh ? 'A free update is ready' : 'Ready for offline use'}
              </p>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--mm-ink-muted)' }}>
                {needRefresh
                  ? 'Refresh once to apply the latest Steady improvements. Your local data stays safe.'
                  : 'Steady is saved on this device and now opens smoothly without internet.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDismissed(true);
                setOfflineReady(false);
                setNeedRefresh(false);
              }}
              className="p-1.5 rounded-full hover:opacity-70 cursor-pointer"
              style={{ color: 'var(--mm-ink-subtle)' }}
              aria-label="Dismiss update notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {needRefresh && (
            <div className="mt-3 flex items-center gap-2">
              <LiquidButton
                type="button"
                variant="primary"
                onClick={() => updateServiceWorker(true)}
                className="px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Update now</span>
              </LiquidButton>
              <LiquidButton
                type="button"
                variant="secondary"
                onClick={() => setDismissed(true)}
                className="px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
              >
                Later
              </LiquidButton>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
