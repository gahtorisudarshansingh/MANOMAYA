import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { InstallGuideModal } from './PWAInstallButton';
import { LIQUID_SPRING, LiquidButton } from './liquid/LiquidGlass';

const DISMISS_KEY = 'steady_install_banner_dismissed_v1';

export function InstallPromptBanner() {
  const { isInstallable, isInstalled, isInIframe, browser, platform, platformName, install } =
    usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (isInstalled || isInIframe) return;
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === 'true') return;
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => setVisible(true), 2200);
    return () => window.clearTimeout(timer);
  }, [isInstalled, isInIframe]);

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) dismiss();
    } else {
      setGuideOpen(true);
    }
  };

  if (isInstalled || typeof document === 'undefined') return null;

  const defaultTab =
    platform === 'ios' || platform === 'ipados'
      ? 'ios'
      : platform === 'mac'
        ? 'mac'
        : platform === 'windows'
          ? 'windows'
          : 'android';

  return (
    <>
      {createPortal(
        <AnimatePresence>
          {visible && (
            <motion.aside
              aria-label="Install Steady app"
              initial={{ opacity: 0, y: 28, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={LIQUID_SPRING}
              className="fixed z-[70] left-3 right-3 md:left-auto md:right-5 md:w-[360px] bottom-[calc(86px+env(safe-area-inset-bottom,0px))] md:bottom-5 mm-surface-modal rounded-[24px] p-3.5 flex items-center gap-3"
            >
              <img
                src="/icon.svg"
                alt="Manomaya"
                className="w-10 h-10 rounded-[12px] shrink-0 shadow-sm"
              />
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold leading-tight" style={{ color: 'var(--mm-ink)' }}>
                  Install Steady on {platformName}
                </p>
                <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--mm-ink-muted)' }}>
                  Works offline · free automatic updates
                </p>
              </div>
              <LiquidButton
                type="button"
                variant="primary"
                onClick={handleInstallClick}
                className="px-3.5 py-2 rounded-full text-xs font-medium shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Install</span>
              </LiquidButton>
              <button
                type="button"
                onClick={dismiss}
                className="p-1.5 rounded-full hover:opacity-75 cursor-pointer shrink-0"
                style={{ color: 'var(--mm-ink-subtle)' }}
                aria-label="Dismiss install banner"
              >
                <X className="w-4 h-4 shrink-0" />
              </button>
            </motion.aside>
          )}
        </AnimatePresence>,
        document.body
      )}

      <InstallGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        defaultTab={defaultTab}
        isInstallable={isInstallable}
        isInIframe={isInIframe}
        isInAppBrowser={browser === 'inapp'}
        platformName={platformName}
        onNativeInstall={install}
      />
    </>
  );
}
