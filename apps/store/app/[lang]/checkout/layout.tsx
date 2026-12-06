import { ShoppingCartSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { SiteLogo } from "@/components/storefront/site-logo";
import { LiveThemeStyle } from "@/components/live-theme-style";
import { getDictionary } from "@repo/core/lib/i18n";
import { getSiteSettings } from "@repo/core/lib/site-settings-server";

// Distraction-free checkout shell (no store navigation), like Shopify's.
export default async function CheckoutLayout({ children, params }: LayoutProps<"/[lang]/checkout">) {
  const { lang } = await params;
  const [settings, dictionary] = await Promise.all([getSiteSettings(), getDictionary(lang)]);

  return (
    <div className="flex min-h-svh flex-col">
      <LiveThemeStyle />
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href={`/${lang}`}>
            <SiteLogo
              name={settings.SITE_NAME}
              logo_url={settings.SITE_LOGO_URL}
              dark_logo_url={settings.SITE_LOGO_DARK_URL}
            />
          </Link>
          <Link
            href={`/${lang}/cart`}
            aria-label={dictionary.checkout.return_to_cart}
            className="text-muted-foreground hover:text-foreground"
          >
            <ShoppingCartSimpleIcon className="size-5" />
          </Link>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
