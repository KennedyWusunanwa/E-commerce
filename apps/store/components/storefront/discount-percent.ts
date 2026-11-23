// The "-20%" badge: how much lower the price is than the compare-at price (store currency).
export function discountPercent(price: number, compare_at_price: number): number {
  return compare_at_price > price ? Math.round((1 - price / compare_at_price) * 100) : 0;
}
