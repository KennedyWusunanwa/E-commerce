import type { Metadata } from "next";
import Link from "next/link";

import { BrandLogoGrid } from "@/components/storefront/brand-logo-grid";
import { getAllStoreCollectionTiles } from "@repo/core/actions/storefront";
import { buildPageMetadata } from "@repo/core/lib/build-page-metadata";
import { getDictionary } from "@repo/core/lib/i18n";
import { Button } from "@repo/ui/components/ui/button";

const MAX_BRANDS = 60;

export async function generateMetadata({ params }: PageProps<"/[lang]/brands">): Promise<Metadata> {
  const { lang } = await params;
  const dictionary = await getDictionary(lang);
  return buildPageMetadata({
    lang,
    path: "/brands",
    title: dictionary.store.brands.meta_title,
    description: dictionary.store.brands.subtitle,
  });
}

// Shop by brand: every published collection as a logo (brands are collections whose picture is
// the brand's logo, Products → Collections).
export default async function BrandsPage({ params }: PageProps<"/[lang]/brands">) {
  const { lang } = await params;
  const [dictionary, collections] = await Promise.all([getDictionary(lang), getAllStoreCollectionTiles(MAX_BRANDS)]);
  const text = dictionary.store.brands;
  const brands = collections.ok ? collections.data : [];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:py-14">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="text-muted-foreground flex items-center gap-2.5 font-mono text-xs tracking-[0.14em] uppercase">
          <span className="bg-brand size-2.5 shrink-0" aria-hidden />
          {text.eyebrow}
        </p>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em] sm:text-5xl">{text.title}</h1>
        <p className="text-muted-foreground text-base sm:text-lg">{text.subtitle}</p>
      </header>
      {brands.length > 0 ? (
        <BrandLogoGrid collections={brands} lang={lang} />
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p className="text-muted-foreground">{text.empty}</p>
          <Button asChild variant="outline">
            <Link href={`/${lang}/shop`}>{dictionary.store.header.shop_all}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
