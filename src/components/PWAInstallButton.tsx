import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Monitor,
  Share,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { usePWAInstall, type InstallPlatform } from '../hooks/usePWAInstall';
import {
  JELLY_TAP_SPRING,
  LiquidButton,
  LiquidModal,
  LiquidSegmentedControl,
  LiquidTabPanel,
} from './liquid/LiquidGlass';

type GuideTab = 'android' | 'ios' | 'mac' | 'windows';

function initialTabForPlatform(platform: InstallPlatform): GuideTab {
  if (platform === 'ios' || platform === 'ipados') return 'ios';
  if (platform === 'mac') return 'mac';
  if (platform === 'windows') return 'windows';
  return 'android';
}

interface Props {
  variant?: 'primary' | 'secondary' | 'compact';
  label?: string;
}

export function PWAInstallButton({ variant = 'secondary', label = 'Install App' }: Props) {
  const { isInstallable, isInstalled, isInIframe, browser, platform, platformName, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const sizeClass =
    variant === 'primary'
      ? 'px-5 py-2.5 text-sm gap-2'
      : variant === 'compact'
        ? 'px-3.5 py-2 text-xs gap-1.5'
        : 'px-5 py-2.5 text-sm gap-2';

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <LiquidButton
        type="button"
        variant={variant === 'primary' ? 'primary' : 'secondary'}
        onClick={handleClick}
        className={`rounded-full font-medium inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer ${sizeClass}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{isInstallable ? `Install on ${platformName}` : label}</span>
      </LiquidButton>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        defaultTab={initialTabForPlatform(platform)}
        isInstallable={isInstallable}
        isInIframe={isInIframe}
        isInAppBrowser={browser === 'inapp'}
        platformName={platformName}
        onNativeInstall={install}
      />
    </>
  );
}

function getInstallLinkInfo() {
  if (typeof window === 'undefined') {
    return { url: '/', isPrivateDevUrl: false };
  }
  const url = new URL(window.location.href);
  const isPrivateDevUrl = url.hostname.startsWith('ais-dev-');
  if (isPrivateDevUrl) {
    url.hostname = url.hostname.replace(/^ais-dev-/, 'ais-pre-');
  }
  return { url: url.toString(), isPrivateDevUrl };
}

export function InstallGuideModal({
  open,
  onClose,
  defaultTab,
  isInstallable,
  isInIframe,
  isInAppBrowser,
  platformName,
  onNativeInstall,
}: {
  open: boolean;
  onClose: () => void;
  defaultTab: GuideTab;
  isInstallable: boolean;
  isInIframe: boolean;
  isInAppBrowser: boolean;
  platformName: string;
  onNativeInstall: () => Promise<boolean>;
}) {
  const [tab, setTab] = useState<GuideTab>(defaultTab);
  const [copied, setCopied] = useState(false);
  const { url: shareableUrl, isPrivateDevUrl } = getInstallLinkInfo();

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareableUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored cleanly inside restricted contexts
    }
  };

  return (
    <LiquidModal
      open={open}
      onClose={onClose}
      align="bottom"
      maxWidthClass="max-w-lg"
      ariaLabel="Install Steady"
    >
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon.svg"
              alt="Manomaya"
              className="w-11 h-11 rounded-[14px] shrink-0 shadow-sm"
            />
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold leading-tight" style={{ color: 'var(--mm-ink)' }}>
                Install Steady
              </h3>
              <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
                Offline app on phone, tablet, Mac &amp; Windows — free updates forever.
              </p>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            transition={JELLY_TAP_SPRING}
            onClick={onClose}
            className="p-2 rounded-full mm-muted cursor-pointer shrink-0"
            style={{ color: 'var(--mm-ink-muted)' }}
            aria-label="Close install guide"
          >
            <X className="w-4 h-4 shrink-0" />
          </motion.button>
        </div>

        {/* One-tap native OS installer when browser allows it */}
        {isInstallable && (
          <LiquidButton
            type="button"
            variant="primary"
            onClick={async () => {
              const ok = await onNativeInstall();
              if (ok) onClose();
            }}
            className="w-full py-3 rounded-full text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Start install on {platformName} now</span>
          </LiquidButton>
        )}

        {/* Helpful notice when opened inside an embedded frame, private dev URL, or in-app viewer */}
        {(isInIframe || isInAppBrowser || isPrivateDevUrl) && !isInstallable && (
          <div className="p-3.5 rounded-[20px] mm-glass-amber text-xs sm:text-sm space-y-2.5">
            <div className="flex items-start gap-2.5">
              <ExternalLink className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--mm-sub-amber-ink)' }} />
              <p style={{ color: 'var(--mm-ink)' }}>
                {isInAppBrowser
                  ? 'Browsers block app installation inside in-app viewers. Open Steady in Safari, Chrome, or Edge to start the install.'
                  : isPrivateDevUrl
                    ? 'You are viewing a private preview link (which shows a 403 error on other devices). Open the shared link below, or use Share/Publish first to install on your phone.'
                    : 'Preview windows block browser installation. Open Steady in its own browser tab to trigger the real one-tap install.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={shareableUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mm-btn-primary px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Open in new tab to install</span>
              </a>
              <LiquidButton
                type="button"
                variant="secondary"
                onClick={handleCopyUrl}
                className="px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                <span>{copied ? 'Link copied!' : 'Copy shared link'}</span>
              </LiquidButton>
            </div>
          </div>
        )}

        {/* Device selector tabs */}
        <LiquidSegmentedControl<GuideTab>
          layoutId="install-guide-device-tab"
          size="sm"
          fullWidth
          value={tab}
          onChange={setTab}
          options={[
            { value: 'android', label: 'Android' },
            { value: 'ios', label: 'iPhone' },
            { value: 'mac', label: 'Mac' },
            { value: 'windows', label: 'Windows' },
          ]}
        />

        <LiquidTabPanel activeKey={tab}>
          {tab === 'android' && (
            <div className="p-4 rounded-[22px] mm-glass-sage space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5 font-semibold" style={{ color: 'var(--mm-ink)' }}>
                <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--mm-sub-sage-ink)' }} />
                <span>Android phone or tablet</span>
              </div>
              <ol className="list-decimal list-inside space-y-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
                <li>Open this link in <strong>Chrome</strong> or <strong>Samsung Internet</strong>.</li>
                <li>Tap <strong>Install Steady</strong> when the banner appears—or tap the <strong>⋮ menu</strong> at top right.</li>
                <li>Select <strong>Install app</strong> (or <strong>Add to Home screen</strong>).</li>
                <li>Steady launches full-screen and saves everything offline on your device.</li>
              </ol>
            </div>
          )}

          {tab === 'ios' && (
            <div className="p-4 rounded-[22px] mm-glass-sky space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5 font-semibold" style={{ color: 'var(--mm-ink)' }}>
                <Share className="w-4 h-4 shrink-0" style={{ color: 'var(--mm-sub-sky-ink)' }} />
                <span>iPhone &amp; iPad (Safari)</span>
              </div>
              <ol className="list-decimal list-inside space-y-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
                <li>Open this link in <strong>Safari</strong> (Apple requires Safari to install web apps).</li>
                <li>Tap the <strong>Share</strong> icon (square with arrow pointing up).</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong>—Steady opens like a native app with no browser bar.</li>
              </ol>
            </div>
          )}

          {tab === 'mac' && (
            <div className="p-4 rounded-[22px] mm-glass-lavender space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5 font-semibold" style={{ color: 'var(--mm-ink)' }}>
                <Laptop className="w-4 h-4 shrink-0" style={{ color: 'var(--mm-sub-lavender-ink)' }} />
                <span>MacBook &amp; iMac (Safari or Chrome)</span>
              </div>
              <ol className="list-decimal list-inside space-y-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
                <li><strong>In Safari:</strong> Click <strong>File</strong> in the top menu bar → <strong>Add to Dock…</strong> → <strong>Add</strong>.</li>
                <li><strong>In Chrome / Edge:</strong> Click the <strong>Install icon</strong> in the right side of the address bar → <strong>Install</strong>.</li>
                <li>Launch Steady directly from your Dock, Spotlight, or Applications.</li>
              </ol>
            </div>
          )}

          {tab === 'windows' && (
            <div className="p-4 rounded-[22px] mm-glass-peach space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5 font-semibold" style={{ color: 'var(--mm-ink)' }}>
                <Monitor className="w-4 h-4 shrink-0" style={{ color: 'var(--mm-sub-peach-ink)' }} />
                <span>Windows 10 / 11 PC (Edge or Chrome)</span>
              </div>
              <ol className="list-decimal list-inside space-y-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
                <li>Open Steady in <strong>Microsoft Edge</strong> or <strong>Google Chrome</strong>.</li>
                <li>Click the <strong>Install Steady</strong> icon inside the right edge of the address bar (or menu → <strong>Apps → Install this site as an app</strong>).</li>
                <li>Click <strong>Install</strong> to pin Steady to your Start Menu, Desktop, and Taskbar.</li>
              </ol>
            </div>
          )}
        </LiquidTabPanel>

        <div className="flex items-center gap-2 text-xs px-1" style={{ color: 'var(--mm-ink-subtle)' }}>
          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--mm-accent)' }} />
          <span>Works 100% offline. Future improvements and themes update automatically.</span>
        </div>

        <LiquidButton
          type="button"
          variant="primary"
          onClick={onClose}
          className="w-full py-2.5 rounded-full text-sm font-medium cursor-pointer"
        >
          Done
        </LiquidButton>
      </div>
    </LiquidModal>
  );
}
