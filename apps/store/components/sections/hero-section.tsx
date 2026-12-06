import Image from "next/image";
import Link from "next/link";

import { sectionButton } from "./section-link";
import { BlurText, plainHeading } from "@/components/storefront/blur-text";
import { HeadingTag } from "@/components/storefront/heading-tag";
import { Button } from "@repo/ui/components/ui/button";
import type { Locale } from "@repo/core/i18nConfig";
import { localized } from "@repo/core/lib/localized";
import type { SectionOf } from "@repo/core/lib/schemas/theme";
import { cn } from "@repo/ui/lib/utils";

type HeroSectionProps = {
  section: SectionOf<"hero">;
  lang: string;
  is_first: boolean;
  // A short line above the heading (the store's tagline).
  eyebrow?: string;
};

export function HeroSection({ section, lang, is_first, eyebrow }: HeroSectionProps) {
  const { settings } = section;
  const locale = lang as Locale;
  const heading = localized(settings.heading, locale);
  const subtitle = localized(settings.subtitle, locale);
  const primary = sectionButton(settings.primary_button, lang);
  const secondary = sectionButton(settings.secondary_button, lang);
  const is_left = settings.alignment === "left";
  const is_large = settings.size === "large";
  const has_image = Boolean(settings.image_url);
  // A centred hero puts its text on the photo; a left-aligned one puts the photo beside the text.
  const is_on_photo = has_image && !is_left;

  const buttons = (primary || secondary) && (
    <div className={cn("flex flex-wrap gap-3", !is_left && "justify-center")}>
      {primary && (
        <Button
          asChild
          size="lg"
          // On a photo the button inverts (light on the dark overlay) and keeps its fill in every theme.
          data-on-image={is_on_photo || undefined}
          className={cn(
            "h-12 px-7 text-base",
            is_on_photo && "bg-primary-foreground text-primary hover:bg-primary-foreground/90",
          )}
        >
          <Link href={primary.href}>{primary.label}</Link>
        </Button>
      )}
      {secondary && (
        <Button
          asChild
          size="lg"
          variant="outline"
          className="h-12 border-current bg-transparent px-7 text-base hover:bg-current/10"
        >
          <Link href={secondary.href}>{secondary.label}</Link>
        </Button>
      )}
    </div>
  );

  // A centred hero with a photo: the photo fills the section and the text sits on it.
  if (is_on_photo) {
    return (
      <section className={cn("relative flex items-end overflow-hidden", is_large ? "min-h-[70svh]" : "min-h-[50svh]")}>
        <Image
          src={settings.image_url}
          alt=""
          fill
          priority={is_first}
          unoptimized
          sizes="100vw"
          className="object-cover"
        />
        {/* A flat primary-coloured layer keeps the text readable in light and dark themes. */}
        <div className="bg-primary/55 absolute inset-0" />
        <div
          className={cn(
            "text-primary-foreground relative mx-auto flex w-full max-w-7xl flex-col gap-5 px-4",
            is_left ? "items-start text-left" : "items-center text-center",
            is_large ? "py-16 sm:py-24" : "py-12 sm:py-16",
          )}
        >
          {heading && (
            <HeadingTag
              is_first={is_first}
              className="font-display max-w-3xl text-4xl leading-[1.02] font-extrabold tracking-[-0.04em] text-balance sm:text-6xl"
            >
              {plainHeading(heading)}
            </HeadingTag>
          )}
          {subtitle && <p className="max-w-xl text-base text-pretty opacity-90 sm:text-lg">{subtitle}</p>}
          {buttons}
        </div>
      </section>
    );
  }

  // Left-aligned: text on the left, the photo on the right. Without a photo the brand's socket
  // plate takes its place on large screens.
  return (
    <section className="border-b">
      <div
        className={cn(
          "mx-auto grid w-full max-w-7xl items-center gap-10 px-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16",
          is_large ? "py-12 sm:py-16 lg:py-20" : "py-10 sm:py-14",
        )}
      >
        <div className={cn("flex flex-col gap-6", is_left ? "items-start text-left" : "items-center text-center")}>
          {eyebrow && (
            <p className="text-muted-foreground flex items-center gap-2.5 font-mono text-xs tracking-[0.14em] uppercase">
              <span className="bg-brand size-2.5 shrink-0" aria-hidden />
              {eyebrow}
            </p>
          )}
          {heading && (
            <HeadingTag
              is_first={is_first}
              aria-label={plainHeading(heading)}
              className="font-display text-[clamp(2.5rem,1.1rem+6vw,5.5rem)] leading-[0.98] font-extrabold tracking-[-0.045em] text-balance"
            >
              <BlurText text={heading} />
            </HeadingTag>
          )}
          {subtitle && <p className="text-muted-foreground max-w-xl text-base text-pretty sm:text-lg">{subtitle}</p>}
          {buttons}
        </div>
        {has_image ? <HeroPhoto src={settings.image_url} is_priority={is_first} /> : <SocketPlate />}
      </div>
    </section>
  );
}

// The hero's photo, standing on a block of the signal colour. A picture from this site ("/…")
// goes through the image optimizer; one from another host is shown as it is.
function HeroPhoto({ src, is_priority }: { src: string; is_priority: boolean }) {
  return (
    <div className="relative w-full max-w-md justify-self-center pr-3 pb-3 lg:max-w-[26rem] lg:justify-self-end">
      <div className="bg-brand absolute inset-0 top-3 left-3 rounded-lg" aria-hidden />
      <div className="bg-muted relative aspect-[4/3] overflow-hidden rounded-lg lg:aspect-[4/5]">
        <Image
          src={src}
          alt=""
          fill
          priority={is_priority}
          unoptimized={!src.startsWith("/")}
          sizes="(min-width: 1024px) 26rem, 100vw"
          className="object-cover object-[50%_30%]"
        />
      </div>
    </div>
  );
}

// The mark at poster size, annotated like a datasheet drawing. Decorative.
function SocketPlate() {
  const label = "absolute font-mono text-[0.6875rem] tracking-[0.14em] uppercase";
  return (
    <div
      aria-hidden
      className="bg-brand text-brand-foreground relative hidden aspect-square w-full max-w-[26rem] justify-self-end rounded-lg lg:block"
    >
      <span className={cn(label, "top-5 left-5")}>Type G</span>
      <span className={cn(label, "top-5 right-5")}>13 A</span>
      <span className={cn(label, "bottom-5 left-5")}>230 V ~ 50 Hz</span>
      <span className={cn(label, "right-5 bottom-5")}>BS 1363</span>
      <svg viewBox="0 0 64 64" className="absolute inset-[16%] size-[68%]">
        <rect x="28" y="10" width="8" height="19" rx="1.5" className="fill-brand-foreground" />
        <rect x="9" y="38" width="17" height="8" rx="1.5" className="fill-brand-foreground" />
        <rect x="38" y="38" width="17" height="8" rx="1.5" className="fill-brand-foreground" />
      </svg>
    </div>
  );
}
