import type { PricedLine } from "@repo/core/lib/checkout/checkout-server";
import type { PricingDiscount } from "@repo/core/lib/checkout/pricing";
import { convertAmount, convertPrice, type PriceContext } from "@repo/core/lib/schemas/markets";

// Checkout amounts in a market's currency (Settings → Markets). Everything is stored in the store
// currency; the checkout converts it before computeTotals, which then works in one currency as before.

// Product prices use the market's rounding; the line total is the rounded price × quantity.
export function convertLines(lines: PricedLine[], context: PriceContext): PricedLine[] {
  if (context.rate === 1 && context.rounding === "none") return lines;
  return lines.map((line) => {
    const unit_price = convertPrice(line.unit_price, context);
    return {
      ...line,
      unit_price,
      compare_at_price: convertPrice(line.compare_at_price, context),
      line_total: unit_price * line.quantity,
    };
  });
}

// Fixed amounts and minimums are converted exactly; percentages stay as they are.
export function convertDiscount(discount: PricingDiscount, context: PriceContext): PricingDiscount {
  if (context.rate === 1) return discount;
  const deal = discount.buy_x_get_y;
  return {
    ...discount,
    value: discount.type === "fixed" ? convertAmount(discount.value, context) : discount.value,
    min_subtotal: convertAmount(discount.min_subtotal, context),
    buy_x_get_y:
      deal && deal.buy.kind === "amount"
        ? { ...deal, buy: { ...deal.buy, value: convertAmount(deal.buy.value, context) } }
        : deal,
  };
}

// A session or order's own rate as a context (amounts only: product prices are already converted).
export function sessionContext(session: { currency: string; exchange_rate: number }): PriceContext {
  return { currency: session.currency, rate: session.exchange_rate || 1, rounding: "none" };
}
