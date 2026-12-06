import Link from "next/link";

import { Button } from "@repo/ui/components/ui/button";
import { getDictionary } from "@repo/core/lib/i18n";
import { getSiteSetting } from "@repo/core/lib/site-settings-server";

// The store's 404, inside the header and footer. A not-found file gets no route params, so it
// speaks the store's default language.
export default async function StoreNotFound() {
  const lang = await getSiteSetting("DEFAULT_LOCALE");
  const text = (await getDictionary(lang)).pages.not_found;

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col items-start gap-6 px-4 py-20 sm:py-28">
      <p className="text-muted-foreground flex items-center gap-2.5 font-mono text-xs tracking-[0.14em] uppercase">
        <span className="bg-brand size-2.5 shrink-0" aria-hidden />
        {text.eyebrow}
      </p>
      <h1 className="font-display max-w-2xl text-4xl leading-[1.02] font-extrabold tracking-[-0.04em] text-balance sm:text-6xl">
        {text.title}
      </h1>
      <p className="text-muted-foreground max-w-xl text-base text-pretty sm:text-lg">{text.body}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg" className="h-12 px-7 text-base">
          <Link href={`/${lang}/shop`}>{text.shop}</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="h-12 border-current bg-transparent px-7 text-base">
          <Link href={`/${lang}`}>{text.home}</Link>
        </Button>
      </div>
    </section>
  );
}
