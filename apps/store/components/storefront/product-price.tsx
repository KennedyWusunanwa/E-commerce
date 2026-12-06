"use client";

import { cn } from "@repo/ui/lib/utils";
import { useMarketPrices } from "@repo/core/providers/markets-provider";

type ProductPriceProps = {
  // Store-currency cents; shown in the visitor's market currency.
  price: number;
  compare_at_price: number;
  currency: string;
  lang: string;
  // "From {price}" when variants have different prices.
  from_label?: string;
  size?: "sm" | "lg";
};

// Sale price + crossed-out original price when compare_at_price is higher.
export function ProductPrice({ price, compare_at_price, currency, lang, from_label, size = "sm" }: ProductPriceProps) {
  const prices = useMarketPrices(currency, lang);
  const is_on_sale = compare_at_price > price;
  const formatted = prices.format(prices.price(price));

  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", size === "lg" ? "text-3xl" : "text-[0.9375rem]")}>
      <span
        className={cn(
          "font-display font-bold tabular-nums",
          size === "lg" ? "tracking-[-0.03em]" : "tracking-[-0.01em]",
          is_on_sale && "text-destructive",
        )}
      >
        {from_label ? from_label.replace("{price}", formatted) : formatted}
      </span>
      {is_on_sale && (
        <s className={cn("text-muted-foreground tabular-nums", size === "lg" ? "text-base" : "text-xs")}>
          {prices.format(prices.price(compare_at_price))}
        </s>
      )}
    </p>
  );
}

// Text with an "{amount}" placeholder (free-shipping lines) filled with a converted amount.
export type MarketTextAmount = { cents: number; currency: string; lang: string };

export function MarketText({ text, amount }: { text: string; amount: MarketTextAmount | null | undefined }) {
  if (!amount) return <>{text}</>;
  return <MarketTextFilled text={text} amount={amount} />;
}

function MarketTextFilled({ text, amount }: { text: string; amount: MarketTextAmount }) {
  const prices = useMarketPrices(amount.currency, amount.lang);
  return <>{text.replace("{amount}", prices.format(prices.amount(amount.cents)))}</>;
}
