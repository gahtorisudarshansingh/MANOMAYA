import type { ReactNode } from 'react';

interface Props {
  imageSrc: string;
  imageAlt: string;
  title: string;
  subtitle: string;
  kicker?: string;
  children?: ReactNode;
  heightClass?: string;
  scrimTone?: 'dark' | 'soft';
}

export function SectionHeroBanner({
  imageSrc,
  imageAlt,
  title,
  subtitle,
  kicker,
  children,
  heightClass = 'min-h-[168px] sm:min-h-[192px]',
  scrimTone = 'dark',
}: Props) {
  return (
    <section className="relative rounded-[28px] overflow-hidden mm-surface">
      <div className={`relative w-full ${heightClass} flex flex-col justify-between p-5 sm:p-7`}>
        <img
          src={imageSrc}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              scrimTone === 'dark'
                ? 'linear-gradient(125deg, rgba(16, 22, 34, 0.66) 0%, rgba(16, 22, 34, 0.38) 55%, rgba(16, 22, 34, 0.22) 100%)'
                : 'linear-gradient(125deg, rgba(22, 34, 48, 0.56) 0%, rgba(22, 34, 48, 0.28) 60%, rgba(22, 34, 48, 0.14) 100%)',
          }}
        />
        {/* Subtle top liquid glass specular edge */}
        <div
          className="absolute inset-0 pointer-events-none rounded-[28px]"
          style={{
            boxShadow:
              'inset 0 1.5px 0.5px rgba(255, 255, 255, 0.55), inset 0 -1px 0.5px rgba(255, 255, 255, 0.2)',
          }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-4 mt-auto">
          <div className="max-w-2xl">
            {kicker && (
              <p className="text-xs font-medium text-white/90 tracking-wide mb-1.5">
                {kicker}
              </p>
            )}
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white text-balance">
              {title}
            </h1>
            <p className="text-sm mt-1.5 text-white/90 leading-relaxed max-w-xl">
              {subtitle}
            </p>
          </div>
          {children && (
            <div className="shrink-0 flex flex-wrap items-center gap-2">
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
