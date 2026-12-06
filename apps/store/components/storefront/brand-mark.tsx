import { cn } from "@repo/ui/lib/utils";

// The store's mark: a three-pin wall socket on the signal colour. Drawn with theme tokens, so it
// follows the theme's accent colour in light and dark mode.
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-8 shrink-0", className)} aria-hidden>
      <rect width="64" height="64" rx="14" className="fill-brand" />
      <rect x="28" y="12" width="8" height="18" rx="1.5" className="fill-brand-foreground" />
      <rect x="11" y="38" width="16" height="8" rx="1.5" className="fill-brand-foreground" />
      <rect x="37" y="38" width="16" height="8" rx="1.5" className="fill-brand-foreground" />
    </svg>
  );
}

// Mark + the store name as a lowercase wordmark (used when no logo image is uploaded).
export function BrandLogo({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="font-display truncate text-[1.375rem] leading-none font-extrabold tracking-[-0.045em] lowercase">
        {name}
      </span>
    </span>
  );
}
