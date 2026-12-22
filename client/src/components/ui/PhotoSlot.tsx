/**
 * A place for a photograph — ADR-043.
 *
 * With `src`, it shows the photo (cropped to fill). Without one, it shows a
 * soft tinted box with a short label, so the layout looks finished and
 * nobody sees a broken image. The label describes the missing photo for
 * whoever adds it later; screen readers skip the placeholder entirely.
 *
 * To add a photo: put the file in `src/assets/photos/`, import it, and pass
 * it as `src` with an `alt` that says what the photo shows.
 */

export type PhotoTone = 'cream' | 'blue' | 'green' | 'gold';

const TONES: Record<PhotoTone, string> = {
  cream: 'bg-[#e9dfca] text-[#6b5c3e]',
  blue: 'bg-brand-soft text-[#1d4f78]',
  green: 'bg-[#e3efe7] text-support',
  gold: 'bg-accent-soft text-accent-ink',
};

export interface PhotoSlotProps {
  label: string;
  src?: string;
  alt?: string;
  tone?: PhotoTone;
  /** Size and shape classes, e.g. `aspect-[4/3] rounded-[2rem]`. */
  className?: string;
}

export function PhotoSlot({ label, src, alt = '', tone = 'cream', className = '' }: PhotoSlotProps) {
  if (src) {
    return <img src={src} alt={alt} loading="lazy" className={`block w-full object-cover ${className}`} />;
  }
  return (
    <div
      aria-hidden="true"
      data-photo-slot={label}
      className={`flex w-full items-center justify-center p-4 text-center text-sm font-bold ${TONES[tone]} ${className}`}
    >
      <span className="flex flex-col items-center gap-2">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <circle cx="9" cy="10" r="1.6" />
          <path d="m21 16-5-5-8 8" />
        </svg>
        {label}
      </span>
    </div>
  );
}
