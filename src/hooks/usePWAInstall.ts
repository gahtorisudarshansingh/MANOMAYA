import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallPlatform = 'ios' | 'ipados' | 'android' | 'mac' | 'windows' | 'other';
export type InstallBrowser = 'safari' | 'chrome' | 'edge' | 'firefox' | 'inapp' | 'other';

// Module-level singleton capture so no component ever misses `beforeinstallprompt`
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedIsInstalled = false;
const listeners = new Set<() => void>();
let initialized = false;

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function initGlobalListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  sharedIsInstalled = detectStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    sharedIsInstalled = true;
    sharedDeferredPrompt = null;
    notifyListeners();
  });
}

function detectEnvironment(): {
  platform: InstallPlatform;
  browser: InstallBrowser;
  isInIframe: boolean;
} {
  if (typeof window === 'undefined') {
    return { platform: 'other', browser: 'other', isInIframe: false };
  }

  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const maxTouch = window.navigator.maxTouchPoints || 0;

  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }

  // Detect platform (including iPadOS 13+ which disguises itself as Macintosh)
  let platform: InstallPlatform = 'other';
  if (/iphone|ipod/.test(uaLower)) {
    platform = 'ios';
  } else if (/ipad/.test(uaLower) || (/macintosh/.test(uaLower) && maxTouch > 1)) {
    platform = 'ipados';
  } else if (/android/.test(uaLower)) {
    platform = 'android';
  } else if (/win/.test(uaLower)) {
    platform = 'windows';
  } else if (/mac os x|macintosh/.test(uaLower)) {
    platform = 'mac';
  }

  // Detect browser / in-app webviews (Etsy, Instagram, Facebook, Gmail, etc.)
  let browser: InstallBrowser = 'other';
  if (/fban|fbav|instagram|line\/|twitter|wv\)|etsy|pinterest|tiktok/.test(uaLower)) {
    browser = 'inapp';
  } else if (/edg\//.test(uaLower) || /edga\/|edgios/.test(uaLower)) {
    browser = 'edge';
  } else if (/chrome|crios|chromium/.test(uaLower) && !/opr\//.test(uaLower)) {
    browser = 'chrome';
  } else if (/firefox|fxios/.test(uaLower)) {
    browser = 'firefox';
  } else if (/safari/.test(uaLower)) {
    browser = 'safari';
  }

  return { platform, browser, isInIframe };
}

export function getPlatformDisplayName(platform: InstallPlatform): string {
  switch (platform) {
    case 'ios':
      return 'iPhone';
    case 'ipados':
      return 'iPad';
    case 'android':
      return 'Android';
    case 'mac':
      return 'Mac';
    case 'windows':
      return 'Windows';
    default:
      return 'your device';
  }
}

export function usePWAInstall() {
  initGlobalListeners();

  const [env] = useState(() => detectEnvironment());
  const [isInstallable, setIsInstallable] = useState(() => Boolean(sharedDeferredPrompt));
  const [isInstalled, setIsInstalled] = useState(() => sharedIsInstalled);

  useEffect(() => {
    initGlobalListeners();
    const sync = () => {
      setIsInstallable(Boolean(sharedDeferredPrompt));
      setIsInstalled(sharedIsInstalled);
    };
    sync();
    listeners.add(sync);

    const mq = window.matchMedia('(display-mode: standalone)');
    const handleMq = () => {
      if (detectStandalone()) {
        sharedIsInstalled = true;
        sync();
      }
    };
    mq.addEventListener?.('change', handleMq);

    return () => {
      listeners.delete(sync);
      mq.removeEventListener?.('change', handleMq);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    if (!sharedDeferredPrompt) return false;
    try {
      await sharedDeferredPrompt.prompt();
      const { outcome } = await sharedDeferredPrompt.userChoice;
      if (outcome === 'accepted') {
        sharedIsInstalled = true;
        sharedDeferredPrompt = null;
        notifyListeners();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const platformName = getPlatformDisplayName(env.platform);

  return {
    isInstallable,
    isInstalled,
    isIOS: env.platform === 'ios' || env.platform === 'ipados',
    platform: env.platform,
    browser: env.browser,
    isInIframe: env.isInIframe,
    platformName,
    install,
  };
}
