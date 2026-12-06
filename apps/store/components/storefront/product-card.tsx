import Image from "next/image";
import Link from "next/link";

import type { StoreProductCard } from "@repo/core/actions/storefront";
import { discountPercent } from "@/components/storefront/discount-percent";
import { ProductPrice } from "@/components/storefront/product-price";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import type { Locale } from "@repo/core/i18nConfig";
import type { Dictionary } from "@repo/core/lib/i18n";
import { localized } from "@repo/core/lib/localized";
import type { ThemeSettings } from "@repo/core/lib/schemas/theme";
import { cn } from "@repo/ui/lib/utils";

const MAX_SWATCHES = 5;

type ProductCardProps = {
  product: StoreProductCard;
  lang: string;
  currency: string;
  dictionary: Dictionary["store"]["card"];
  // Set on the first row so the largest images load first (LCP).
  is_priority?: boolean;
  // The theme's card style.
  card_style?: ThemeSettings["product_card"];
};

// What each theme card style changes: the frame, the picture's shape and fit, the text and the badges.
const CARD_STYLES = {
  plain: {
    article: "gap-3",
    media: "aspect-[3/4] rounded-lg",
    fit: "object-cover",
    body: "",
    title: "",
    badge: "bg-background/90 rounded-full",
  },
  // Catalogue card: a ruled frame, a square picture, text on the left.
  framed: {
    article: "bg-card hover:border-foreground/40 h-full overflow-hidden rounded-lg border transition-colors",
    media: "aspect-square border-b",
    fit: "object-cover",
    body: "gap-1.5 p-3 sm:p-4",
    title: "line-clamp-2",
    badge: "rounded-sm",
  },
  minimal: {
    article: "gap-3",
    media: "aspect-[3/4] rounded-none",
    fit: "object-cover",
    body: "gap-0.5",
    title: "text-xs tracking-wide uppercase",
    badge: "bg-background/90 rounded-none",
  },
  bold: {
    article: "border-foreground gap-3 border-2",
    media: "aspect-[3/4] rounded-none",
    fit: "object-cover",
    body: "px-3 pb-3",
    title: "font-semibold uppercase",
    badge: "bg-primary text-primary-foreground rounded-none",
  },
} as const;

export function ProductCard({
  product,
  lang,
  currency,
  dictionary,
  is_priority,
  card_style = "plain",
}: ProductCardProps) {
  const style = CARD_STYLES[card_style];
  const is_framed = card_style === "framed";
  const title = localized(product.title, lang as Locale);
  const discount = discountPercent(product.price, product.compare_at_price);
  const is_new = product.is_new;
  const extra_colors = product.colors.length - MAX_SWATCHES;
  const badge = "px-2 py-1 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.06em] uppercase";

  return (
    <article className={cn("group relative flex flex-col", style.article)}>
      <div className={cn("bg-muted relative overflow-hidden", is_framed && "bg-card", style.media)}>
        {product.image ? (
          <>
            <Image
              src={product.image}
              alt={title}
              fill
              priority={is_priority}
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
              className={cn(
                "transition duration-500 group-hover:scale-[1.03]",
                style.fit,
                product.hover_image && "group-hover:opacity-0",
              )}
            />
            {product.hover_image && (
              <Image
                src={product.hover_image}
                alt=""
                fill
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                className={cn(
                  "opacity-0 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100",
                  style.fit,
                )}
              />
            )}
          </>
        ) : (
          // No photo yet: the socket outline as a calm placeholder instead of a broken image.
          <div className="flex size-full items-center justify-center" aria-hidden>
            <svg viewBox="0 0 64 64" className="text-border size-2/5">
              <rect x="2" y="2" width="60" height="60" rx="13" fill="none" stroke="currentColor" strokeWidth="2" />
              <rect x="28" y="12" width="8" height="18" rx="1.5" fill="currentColor" />
              <rect x="11" y="38" width="16" height="8" rx="1.5" fill="currentColor" />
              <rect x="37" y="38" width="16" height="8" rx="1.5" fill="currentColor" />
            </svg>
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {product.is_sold_out ? (
            <span className={cn(badge, style.badge, is_framed && "bg-muted text-muted-foreground")}>
              {dictionary.sold_out}
            </span>
          ) : discount > 0 ? (
            <span
              className={cn(
                badge,
                "text-destructive",
                style.badge,
                is_framed && "bg-foreground text-background",
                card_style === "bold" && "text-primary-foreground",
              )}
            >
              -{discount}%
            </span>
          ) : is_new ? (
            <span className={cn(badge, style.badge, is_framed && "bg-brand text-brand-foreground")}>
              {dictionary.new}
            </span>
          ) : null}
        </div>
        <WishlistButton product_id={product.id} dictionary={dictionary.wishlist} className="absolute top-2 right-2" />
      </div>

      <div className={cn("flex flex-1 flex-col gap-1", style.body)}>
        <h3 className={cn("text-sm leading-snug font-medium text-pretty", style.title)}>
          <Link href={`/${lang}/shop/${product.slug}`} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        {product.colors.length > 1 && (
          <ul className="flex items-center gap-1.5 py-0.5" aria-label={dictionary.colors}>
            {product.colors.slice(0, MAX_SWATCHES).map((color) => (
              <li
                key={color.name}
                title={color.name}
                className="ring-border size-3.5 rounded-full ring-1 ring-offset-1"
                style={{ backgroundColor: color.hex || undefined }}
              >
                <span className="sr-only">{color.name}</span>
              </li>
            ))}
            {extra_colors > 0 && (
              <li className="text-muted-foreground text-xs">
                {dictionary.more_colors.replace("{count}", String(extra_colors))}
              </li>
            )}
          </ul>
        )}
        <div className={cn(is_framed && "mt-auto pt-1")}>
          <ProductPrice
            price={product.price}
            compare_at_price={product.compare_at_price}
            currency={currency}
            lang={lang}
            from_label={product.has_price_range ? dictionary.from : undefined}
          />
          {is_framed && !product.is_sold_out && (
            <p className="text-muted-foreground mt-1.5 flex items-center gap-1.5 font-mono text-[0.6875rem] tracking-[0.06em] uppercase">
              <span className="bg-success-foreground size-1.5 rounded-full" aria-hidden />
              {dictionary.in_stock}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
