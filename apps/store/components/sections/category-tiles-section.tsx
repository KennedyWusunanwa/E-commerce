import {
  ArrowUpRightIcon,
  FanIcon,
  LightbulbIcon,
  LightningIcon,
  PackageIcon,
  PipeIcon,
  PlugIcon,
  PlugsConnectedIcon,
  SolarPanelIcon,
  WrenchIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";

import type { StoreCategory } from "@repo/core/actions/storefront";
import { SectionHeading } from "@/components/storefront/section-heading";
import type { Locale } from "@repo/core/i18nConfig";
import { localized } from "@repo/core/lib/localized";
import type { SectionOf } from "@repo/core/lib/schemas/theme";

type CategoryTilesSectionProps = {
  section: SectionOf<"category_tiles">;
  categories: StoreCategory[];
  lang: string;
};

// The chosen categories, in the chosen order; none chosen = the first top-level ones.
export function pickCategories(section: SectionOf<"category_tiles">, categories: StoreCategory[]): StoreCategory[] {
  const { category_ids, limit } = section.settings;
  if (category_ids.length === 0) return categories.filter((category) => !category.parent).slice(0, limit);
  return category_ids
    .map((id) => categories.find((category) => category.id === id))
    .filter((category) => category !== undefined)
    .slice(0, limit);
}

// A category without a photo gets a pictogram guessed from its address (slug); a box otherwise.
const PICTOGRAMS: { pattern: RegExp; Icon: PhosphorIcon }[] = [
  { pattern: /cable|wire/, Icon: PlugsConnectedIcon },
  { pattern: /switch|socket|plug/, Icon: PlugIcon },
  { pattern: /light|lamp|bulb/, Icon: LightbulbIcon },
  { pattern: /protect|breaker|fuse|distribution/, Icon: LightningIcon },
  { pattern: /solar|inverter|battery/, Icon: SolarPanelIcon },
  { pattern: /fan|cool|air/, Icon: FanIcon },
  { pattern: /tool|tester|meter/, Icon: WrenchIcon },
  { pattern: /conduit|pipe|trunking/, Icon: PipeIcon },
];

function CategoryPictogram({ slug, className }: { slug: string; className?: string }) {
  const { Icon } = PICTOGRAMS.find(({ pattern }) => pattern.test(slug)) ?? { Icon: PackageIcon };
  return <Icon className={className} weight="light" aria-hidden />;
}

export function CategoryTilesSection({ section, categories, lang }: CategoryTilesSectionProps) {
  const locale = lang as Locale;
  const tiles = pickCategories(section, categories);
  if (tiles.length === 0) return null;
  const heading = localized(section.settings.heading, locale);

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:gap-8 sm:py-16">
      {heading && <SectionHeading title={heading} />}
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {tiles.map((category, index) => {
          return (
            <li key={category.id}>
              {category.image_url ? (
                // With a photo: the picture on top, the number and name on a ruled strip below.
                <Link
                  href={`/${lang}/shop?category=${category.slug}`}
                  className="group bg-card hover:border-foreground/40 flex h-full flex-col overflow-hidden rounded-lg border transition-colors"
                >
                  <span className="bg-muted relative block aspect-[4/3] overflow-hidden">
                    <Image
                      src={category.image_url}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover transition duration-500 group-hover:scale-[1.04]"
                    />
                  </span>
                  <span className="flex flex-1 items-center justify-between gap-3 border-t p-3 sm:p-4">
                    <span className="font-display text-sm leading-tight font-bold tracking-[-0.02em] text-balance sm:text-base">
                      {localized(category.name, locale)}
                    </span>
                    <span className="bg-brand text-brand-foreground flex size-7 shrink-0 items-center justify-center rounded-sm">
                      <ArrowUpRightIcon
                        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden
                      />
                    </span>
                  </span>
                </Link>
              ) : (
                <Link
                  href={`/${lang}/shop?category=${category.slug}`}
                  className="group bg-card hover:bg-brand hover:text-brand-foreground hover:border-brand flex h-full min-h-36 flex-col justify-between gap-6 rounded-lg border p-4 transition-colors duration-200 sm:min-h-44 sm:p-5"
                >
                  <span className="flex items-start justify-between">
                    <CategoryPictogram slug={category.slug} className="size-9 sm:size-11" />
                    <span className="flex items-center gap-2">
                      <span className="text-muted-foreground group-hover:text-brand-foreground font-mono text-xs tabular-nums transition-colors">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <ArrowUpRightIcon
                        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden
                      />
                    </span>
                  </span>
                  <span className="font-display text-base leading-tight font-bold tracking-[-0.02em] text-balance sm:text-lg">
                    {localized(category.name, locale)}
                  </span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
