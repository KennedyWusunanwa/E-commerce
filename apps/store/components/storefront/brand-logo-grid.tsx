import Image from "next/image";
import Link from "next/link";

import type { StoreCollectionTile } from "@repo/core/actions/storefront";
import type { Locale } from "@repo/core/i18nConfig";
import { localized } from "@repo/core/lib/localized";

type BrandLogoGridProps = { collections: StoreCollectionTile[]; lang: string };

// Brands as a ruled grid of logos, each linking to its collection. Every cell keeps a light
// surface in dark mode too, since most logos are drawn for a light background. A brand without a
// logo shows its name.
export function BrandLogoGrid({ collections, lang }: BrandLogoGridProps) {
  const locale = lang as Locale;
  return (
    <ul className="bg-border grid grid-cols-2 gap-px overflow-hidden rounded-lg border sm:grid-cols-3 lg:grid-cols-6">
      {collections.map((collection) => {
        const name = localized(collection.title, locale);
        return (
          <li key={collection.id} className="bg-card dark:bg-foreground flex">
            <Link
              href={`/${lang}/collections/${collection.slug}`}
              aria-label={name}
              className="group relative flex h-24 flex-1 items-center justify-center p-5 sm:h-28"
            >
              {collection.image_url ? (
                <span className="relative block h-full w-full transition-transform duration-200 group-hover:scale-105">
                  <Image
                    src={collection.image_url}
                    alt={name}
                    fill
                    sizes="(min-width: 1024px) 180px, 33vw"
                    className="object-contain"
                  />
                </span>
              ) : (
                <span className="font-display dark:text-background text-center text-lg leading-tight font-extrabold tracking-[-0.03em] text-balance">
                  {name}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
