import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  type HTMLMotionProps,
  type Transition,
} from 'framer-motion';

/**
 * Spring presets calibrated from Apple WWDC 2025 / iOS 26 Liquid Glass physics:
 * - Slightly lower stiffness + tuned mass gives viscous, fluid momentum between clicks
 * - Controlled damping produces one soft organic settle (never stiff, never jittery)
 */
export const LIQUID_SPRING: Transition = {
  type: 'spring',
  mass: 0.92,
  stiffness: 270,
  damping: 24,
  restDelta: 0.0005,
};

export const DROPLET_SPRING: Transition = {
  type: 'spring',
  mass: 0.88,
  stiffness: 285,
  damping: 21,
  restDelta: 0.0005,
};

export const PAGE_GLIDE_SPRING: Transition = {
  type: 'spring',
  mass: 0.84,
  stiffness: 295,
  damping: 26,
  restDelta: 0.0005,
};

export const JELLY_TAP_SPRING: Transition = {
  type: 'spring',
  mass: 0.52,
  stiffness: 430,
  damping: 18,
};

export const SOFT_EXIT_TRANSITION: Transition = {
  duration: 0.16,
  ease: [0.32, 0.72, 0, 1],
};

export const MODAL_BACKDROP_TRANSITION: Transition = {
  duration: 0.26,
  ease: [0.22, 1, 0.36, 1],
};

/**
 * Smooth convex bevel displacement map (capsule/rounded-rect lens geometry):
 * - Center 60% is pure neutral (128, 128) so text stays razor sharp & undistorted
 * - Outer 20% curved bevel bends background shapes inward/outward like a real thick glass droplet
 * - Paired with subtle RGB channel offset for delicate chromatic dispersion along curved edges
 */
function buildConvexLensMap(strength = 1): string {
  const high = Math.round(128 + 116 * strength);
  const midHigh = Math.round(128 + 42 * strength);
  const midLow = Math.round(128 - 42 * strength);
  const low = Math.round(128 - 116 * strength);

  return encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" preserveAspectRatio="none">
      <defs>
        <linearGradient id="bx" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="rgb(${high},128,128)"/>
          <stop offset="7%" stop-color="rgb(${midHigh},128,128)"/>
          <stop offset="20%" stop-color="rgb(128,128,128)"/>
          <stop offset="80%" stop-color="rgb(128,128,128)"/>
          <stop offset="93%" stop-color="rgb(${midLow},128,128)"/>
          <stop offset="100%" stop-color="rgb(${low},128,128)"/>
        </linearGradient>
        <linearGradient id="by" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="rgb(128,${high},128)"/>
          <stop offset="9%" stop-color="rgb(128,${midHigh},128)"/>
          <stop offset="24%" stop-color="rgb(128,128,128)"/>
          <stop offset="76%" stop-color="rgb(128,128,128)"/>
          <stop offset="91%" stop-color="rgb(128,${midLow},128)"/>
          <stop offset="100%" stop-color="rgb(128,${low},128)"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="rgb(128,128,128)"/>
      <rect width="256" height="256" fill="url(#bx)"/>
      <rect width="256" height="256" fill="url(#by)" opacity="0.92" style="mix-blend-mode:overlay"/>
      <rect x="28" y="34" width="200" height="188" rx="68" fill="rgb(128,128,128)" opacity="0.9"/>
    </svg>`
  );
}

const DOCK_LENS_URI = buildConvexLensMap(0.95);
const DROPLET_LENS_URI = buildConvexLensMap(1.0);

/**
 * Global hidden SVG optical filter pipeline for genuine Liquid Glass bezel bending
 * and subtle chromatic prism edge dispersion (Chromium-accelerated via backdrop-filter: url()).
 * Safari/Firefox smoothly fall back to multi-layer blur + saturate + double specular rims.
 */
export function LiquidGlassFilterDefs() {
  return (
    <svg
      aria-hidden="true"
      className="fixed w-0 h-0 pointer-events-none overflow-hidden"
      style={{ position: 'fixed', width: 0, height: 0, left: -9999, top: -9999 }}
    >
      <defs>
        {/* Dock & Header curved bezel refraction (subtle enough for sharp readability) */}
        <filter
          id="mm-liquid-lens"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={`data:image/svg+xml,${DOCK_LENS_URI}`}
            result="lensMap"
            preserveAspectRatio="none"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="16"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispR"
          />
          <feColorMatrix
            in="dispR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="r"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="13"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispG"
          />
          <feColorMatrix
            in="dispG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="g"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispB"
          />
          <feColorMatrix
            in="dispB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="b"
          />
          <feBlend in="r" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b" mode="screen" result="rgb" />
          <feGaussianBlur in="rgb" stdDeviation="0.25" />
        </filter>

        {/* Hero / Active Droplet convex lens with delicate prism edge dispersion */}
        <filter
          id="mm-liquid-droplet-lens"
          x="-10%"
          y="-10%"
          width="120%"
          height="120%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={`data:image/svg+xml,${DROPLET_LENS_URI}`}
            result="dropletMap"
            preserveAspectRatio="none"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="dropletMap"
            scale="24"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dR"
          />
          <feColorMatrix
            in="dR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="dr"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="dropletMap"
            scale="19"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dG"
          />
          <feColorMatrix
            in="dG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="dg"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="dropletMap"
            scale="14"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dB"
          />
          <feColorMatrix
            in="dB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="db"
          />
          <feBlend in="dr" in2="dg" mode="screen" result="drg" />
          <feBlend in="drg" in2="db" mode="screen" result="drgb" />
          <feGaussianBlur in="drgb" stdDeviation="0.18" />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Click-origin fluid caustic ripple (pure GPU transform + opacity, zero layout shift).
 */
export function useLiquidRipple() {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const counterRef = useRef(0);

  const triggerRipple = (e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = ++counterRef.current;
    setRipples((prev) => [...prev.slice(-2), { id, x, y }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 620);
  };

  const rippleLayer = (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ opacity: 0.45, scale: 0.2 }}
            animate={{ opacity: 0, scale: 2.8 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
            style={{
              left: r.x - 28,
              top: r.y - 28,
              width: 56,
              height: 56,
              background:
                'radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.2) 48%, transparent 72%)',
            }}
            className="absolute rounded-full pointer-events-none will-change-transform"
          />
        ))}
      </AnimatePresence>
    </span>
  );

  return { triggerRipple, rippleLayer };
}

/**
 * Morphing Liquid Glass active indicator (`layoutId` droplet) with:
 * - True curved lens refraction (`mm-liquid-droplet-hero`) or tinted dock optics
 * - Crisp double specular bevel arc (top-left bright highlight + bottom-right caustics)
 * - Subtle chromatic prism edge rim
 * - Silky spring momentum with squash-and-stretch feel
 */
interface LiquidLensIndicatorProps {
  layoutId: string;
  variant?: 'light' | 'hero' | 'dock' | 'mode';
  className?: string;
}

export function LiquidLensIndicator({
  layoutId,
  variant = 'light',
  className = '',
}: LiquidLensIndicatorProps) {
  const variantClass =
    variant === 'hero'
      ? 'mm-liquid-droplet-hero'
      : variant === 'dock'
        ? 'mm-liquid-nav-pill'
        : variant === 'mode'
          ? 'mm-liquid-mode-pill'
          : 'mm-liquid-droplet';

  return (
    <motion.span
      layoutId={layoutId}
      transition={DROPLET_SPRING}
      className={`${variantClass} absolute inset-0 rounded-full overflow-hidden pointer-events-none will-change-transform ${className}`}
      style={{ transformOrigin: 'center center' }}
      aria-hidden="true"
    >
      {/* Top-left bright specular caustic crescent */}
      <span
        className="absolute inset-x-[8%] top-[1px] h-[38%] rounded-full pointer-events-none"
        style={{
          background:
            variant === 'mode'
              ? 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.0) 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.0) 100%)',
        }}
      />
      {/* Delicate bottom-edge internal caustic bounce */}
      <span
        className="absolute inset-x-[16%] bottom-[1px] h-[22%] rounded-full pointer-events-none"
        style={{
          background:
            'linear-gradient(0deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.0) 100%)',
        }}
      />
      {/* Delicate travelling prism edge shimmer on arrival */}
      <motion.span
        initial={{ x: '-90%', opacity: 0.7 }}
        animate={{ x: '110%', opacity: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-y-0 w-[60%] pointer-events-none"
        style={{
          background:
            'linear-gradient(105deg, transparent 0%, rgba(180,232,255,0.28) 38%, rgba(255,255,255,0.52) 50%, rgba(255,214,230,0.26) 64%, transparent 100%)',
        }}
      />
    </motion.span>
  );
}

/**
 * Interactive pointer-tracking specular glare overlay for floating glass docks/headers.
 */
export function LiquidDockSurface({
  children,
  className = '',
  innerClassName = 'h-full w-full flex flex-col justify-between',
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [glare, setGlare] = useState({ x: 50, y: 0, active: false });

  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        setGlare({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
          active: true,
        });
      }}
      onMouseLeave={() => setGlare((g) => ({ ...g, active: false }))}
      className={`relative mm-glass-dock ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: glare.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.28), transparent 64%)`,
        }}
      />
      <div className={`relative z-[1] min-h-0 ${innerClassName}`}>{children}</div>
    </div>
  );
}

export type GlassTint = 'neutral' | 'peach' | 'sky' | 'sage' | 'lavender' | 'rose' | 'amber';

interface LiquidGlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: ReactNode;
  tint?: GlassTint;
  interactive?: boolean;
  specular?: boolean;
  className?: string;
}

const TINT_CLASS: Record<GlassTint, string> = {
  neutral: 'mm-surface',
  peach: 'mm-glass-peach',
  sky: 'mm-glass-sky',
  sage: 'mm-glass-sage',
  lavender: 'mm-glass-lavender',
  rose: 'mm-glass-rose',
  amber: 'mm-glass-amber',
};

/**
 * Translucent Liquid Glass card with subsurface scattering tint, pointer-tracking
 * specular reflection, and soft elastic press/hover feedback.
 */
export function LiquidGlassCard({
  children,
  tint = 'neutral',
  interactive = false,
  specular = true,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...rest
}: LiquidGlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [sheen, setSheen] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 0,
    active: false,
  });

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (specular && cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setSheen({ x, y, active: true });
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (specular) {
      setSheen((s) => ({ ...s, active: false }));
    }
    onMouseLeave?.(e);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      whileHover={interactive ? { y: -2.5, scale: 1.008 } : undefined}
      whileTap={interactive ? { scale: 0.98, y: 0 } : undefined}
      transition={LIQUID_SPRING}
      className={`relative overflow-hidden ${TINT_CLASS[tint]} ${className}`}
      {...rest}
    >
      {specular && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: sheen.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${sheen.x}% ${sheen.y}%, rgba(255,255,255,0.32), transparent 62%)`,
          }}
        />
      )}
      <div className="relative z-[1] h-full flex flex-col">{children}</div>
    </motion.div>
  );
}

interface LiquidSegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface LiquidSegmentedControlProps<T extends string> {
  options: LiquidSegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: 'sm' | 'md';
  variant?: 'light' | 'hero';
  fullWidth?: boolean;
  className?: string;
}

/**
 * Isolated `LayoutGroup` Liquid Glass Segmented Control with convex gliding droplet
 * and click-origin caustic ripple.
 */
export function LiquidSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  variant = 'light',
  fullWidth = false,
  className = '',
}: LiquidSegmentedControlProps<T>) {
  const trackClass = variant === 'hero' ? 'mm-glass-chip' : 'mm-segmented-track';

  return (
    <LayoutGroup id={`seg-${layoutId}`}>
      <div
        className={`${trackClass} p-1 rounded-full inline-flex items-center gap-0.5 ${
          fullWidth ? 'w-full flex' : ''
        } ${className}`}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <LiquidSegmentedButton
              key={opt.value}
              active={active}
              layoutId={layoutId}
              variant={variant}
              size={size}
              fullWidth={fullWidth}
              onClick={() => onChange(opt.value)}
            >
              {opt.icon}
              <span className="truncate">{opt.label}</span>
            </LiquidSegmentedButton>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

function LiquidSegmentedButton({
  active,
  layoutId,
  variant,
  size,
  fullWidth,
  onClick,
  children,
}: {
  active: boolean;
  layoutId: string;
  variant: 'light' | 'hero';
  size: 'sm' | 'md';
  fullWidth: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const { triggerRipple, rippleLayer } = useLiquidRipple();

  return (
    <motion.button
      type="button"
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      whileTap={{ scale: 0.94 }}
      transition={JELLY_TAP_SPRING}
      className={`relative overflow-hidden rounded-full font-medium whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors duration-200 ${
        fullWidth ? 'flex-1 min-w-0' : 'shrink-0'
      } ${
        size === 'sm'
          ? 'px-3 py-1.5 text-xs min-h-[32px]'
          : 'px-3.5 py-2 text-xs sm:text-sm min-h-[38px]'
      }`}
      style={{
        color:
          variant === 'hero'
            ? '#FFFFFF'
            : active
              ? 'var(--mm-ink)'
              : 'var(--mm-ink-muted)',
        textShadow: variant === 'hero' && active ? '0 1px 6px rgba(0,0,0,0.32)' : undefined,
      }}
    >
      {active && <LiquidLensIndicator layoutId={layoutId} variant={variant} />}
      {rippleLayer}
      <motion.span
        layout="position"
        className="relative z-[1] inline-flex items-center gap-1.5 truncate"
      >
        {children}
      </motion.span>
    </motion.button>
  );
}

interface LiquidModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
  align?: 'center' | 'top' | 'bottom';
  ariaLabel?: string;
}

/**
 * Spring-animated Liquid Glass modal / bottom sheet with blurred dim backdrop,
 * elastic fluid expansion on open, and crisp retraction on exit.
 */
export function LiquidModal({
  open,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
  align = 'center',
  ariaLabel,
}: LiquidModalProps) {
  // Lock background page scroll while modal is open so touch/wheel scrolls the modal cleanly
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (typeof document === 'undefined') return null;

  const alignClasses =
    align === 'bottom'
      ? 'items-end justify-center p-0 sm:p-4 sm:items-center'
      : align === 'top'
        ? 'items-start justify-center p-4 pt-[8vh]'
        : 'items-center justify-center p-4';

  const panelVariants =
    align === 'bottom'
      ? {
          initial: { opacity: 0, y: 78, scale: 0.95 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: 52, scale: 0.97 },
        }
      : {
          initial: { opacity: 0, y: 20, scale: 0.9 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: 12, scale: 0.95 },
        };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          className={`fixed inset-0 z-[100] flex ${alignClasses} overflow-y-auto overscroll-contain`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
        >
          <motion.div
            aria-hidden="true"
            className="fixed inset-0 bg-black/38"
            initial={{ backdropFilter: 'blur(0px)' }}
            animate={{ backdropFilter: 'blur(18px)' }}
            exit={{ backdropFilter: 'blur(0px)' }}
            transition={MODAL_BACKDROP_TRANSITION}
          />
          <motion.div
            className={`relative z-[1] w-full ${maxWidthClass} max-h-[88dvh] overflow-y-auto overscroll-contain ${
              align === 'bottom' ? 'rounded-t-[32px] sm:rounded-[30px]' : 'rounded-[30px]'
            } mm-surface-modal will-change-transform`}
            initial={panelVariants.initial}
            animate={panelVariants.animate}
            exit={panelVariants.exit}
            transition={LIQUID_SPRING}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/**
 * Animated capsule button with tactile liquid press bounce, specular rim highlight,
 * and click-origin caustic ripple.
 */
interface LiquidButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
}

export function LiquidButton({
  children,
  variant = 'secondary',
  className = '',
  onClick,
  ...rest
}: LiquidButtonProps) {
  const { triggerRipple, rippleLayer } = useLiquidRipple();
  const variantClass =
    variant === 'primary'
      ? 'mm-btn-primary'
      : variant === 'secondary'
        ? 'mm-btn-secondary'
        : 'mm-btn-ghost';

  return (
    <motion.button
      whileHover={{ y: -1.5, scale: 1.02 }}
      whileTap={{ scale: 0.93, y: 0 }}
      transition={JELLY_TAP_SPRING}
      onClick={(e) => {
        triggerRipple(e);
        onClick?.(e);
      }}
      className={`relative overflow-hidden ${variantClass} ${className}`}
      {...rest}
    >
      {rippleLayer}
      <span className="relative z-[1] inline-flex items-center justify-center gap-1.5">
        {children}
      </span>
    </motion.button>
  );
}

/**
 * Smooth page transition wrapper — MUST receive `key={viewKey}` directly on the
 * `<LiquidPageTransition key={viewKey}>` element inside `<AnimatePresence mode="wait">`.
 */
export function LiquidPageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.988 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.992 }}
      transition={PAGE_GLIDE_SPRING}
      className="will-change-transform"
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth tab-panel switcher for sub-tabs inside Budget, Meals, Brain Dump, etc.
 */
export function LiquidTabPanel({
  activeKey,
  children,
  className = '',
}: {
  activeKey: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={activeKey}
        initial={{ opacity: 0, y: 10, scale: 0.992 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.995 }}
        transition={{
          type: 'spring',
          mass: 0.78,
          stiffness: 320,
          damping: 26,
        }}
        className={`will-change-transform ${className}`}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
