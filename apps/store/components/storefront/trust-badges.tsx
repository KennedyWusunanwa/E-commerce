import { ArrowCounterClockwiseIcon, MoneyIcon, ShieldCheckIcon, TruckIcon } from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";

import type { Dictionary } from "@repo/core/lib/i18n";
import { hasCashOnDelivery } from "@repo/core/lib/payment-methods";
import type { SiteSettings } from "@repo/core/lib/site-settings";
import { MarketText, type MarketTextAmount } from "@/components/storefront/product-price";

// `body` may hold "{amount}": filled in the visitor's currency where it's shown.
type Badge = { Icon: PhosphorIcon; title: string; body: string; amount: MarketTextAmount | null };

// Reassurance messages built from settings, so they're always true for this store.
export function trustBadges(settings: SiteSettings, dictionary: Dictionary["store"]["trust"], lang: string): Badge[] {
  const rates = settings.SHIPPING_RATES;
  const min_days = Math.min(...rates.map((rate) => rate.min_days));
  const max_days = Math.max(...rates.map((rate) => rate.max_days));
  const badges: Badge[] = [];

  if (settings.FREE_SHIPPING_THRESHOLD > 0) {
    badges.push({
      Icon: TruckIcon,
      title: dictionary.free_shipping_title,
      body: dictionary.free_shipping_body,
      amount: { cents: settings.FREE_SHIPPING_THRESHOLD, currency: settings.CURRENCY, lang },
    });
  } else {
    badges.push({
      Icon: TruckIcon,
      title: dictionary.delivery_title,
      body: dictionary.delivery_body.replace("{min}", String(min_days)).replace("{max}", String(max_days)),
      amount: null,
    });
  }
  if (settings.RETURNS_DAYS > 0) {
    badges.push({
      Icon: ArrowCounterClockwiseIcon,
      title: dictionary.returns_title,
      body: dictionary.returns_body.replace("{days}", String(settings.RETURNS_DAYS)),
      amount: null,
    });
  }
  if (hasCashOnDelivery(settings)) {
    badges.push({ Icon: MoneyIcon, title: dictionary.cod_title, body: dictionary.cod_body, amount: null });
  }
  badges.push({ Icon: ShieldCheckIcon, title: dictionary.secure_title, body: dictionary.secure_body, amount: null });
  return badges;
}

// A ruled strip: hairlines between the cells come from the gap showing the border colour.
export function TrustBadges({ badges }: { badges: Badge[] }) {
  return (
    <ul className="bg-border grid grid-cols-2 gap-px lg:grid-cols-4">
      {badges.map(({ Icon, title, body, amount }) => (
        <li key={title} className="bg-background flex items-start gap-3 px-4 py-5">
          <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-muted-foreground text-sm text-pretty">
              <MarketText text={body} amount={amount} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
