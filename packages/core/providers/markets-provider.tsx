"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

import {
  baseContext,
  convertAmount,
  convertPrice,
  MARKET_COOKIE,
  priceContextFor,
  type Market,
  type PriceContext,
} from "@repo/core/lib/schemas/markets";
import { formatCurrency } from "@repo/core/lib/utils/format";

// The store's markets (public setting) for converting prices on the visitor's device. Store
// pages are cached for everyone, so the visitor's market comes from the "market" cookie here.

type MarketsValue = { markets: readonly Market[]; base_currency: string };

const MarketsContext = createContext<MarketsValue | null>(null);

export function MarketsProvider({
  markets,
  base_currency,
  children,
}: MarketsValue & { children: ReactNode }) {
  return <MarketsContext.Provider value={{ markets, base_currency }}>{children}</MarketsContext.Provider>;
}

const CHANGE_EVENT = "market-change";

function readCountry(): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${MARKET_COOKIE}=([A-Z]{2})(?:;|$)`));
  return match?.[1] ?? "";
}

function subscribe(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
}

// The visitor's country ("" on the server and before hydration).
export function useMarketCountry(): string {
  return useSyncExternalStore(subscribe, readCountry, () => "");
}

// Saves the visitor's choice for a year and updates every price on the page.
export function setMarketCountry(country: string) {
  document.cookie = `${MARKET_COOKIE}=${country}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export type MarketPrices = {
  context: PriceContext;
  // A product price (rounded the market's way) / any other amount, both from store-currency cents.
  price: (cents: number) => number;
  amount: (cents: number) => number;
  // Formats cents that are already in the context's currency.
  format: (cents: number) => string;
};

// `currency` is the store currency the server rendered with (used when no provider is mounted).
export function useMarketPrices(currency: string, lang: string): MarketPrices {
  const value = useContext(MarketsContext);
  const country = useMarketCountry();
  const context = value ? priceContextFor(value.markets, value.base_currency, country) : baseContext(currency);
  return {
    context,
    price: (cents) => convertPrice(cents, context),
    amount: (cents) => convertAmount(cents, context),
    format: (cents) => formatCurrency(cents, context.currency, lang),
  };
}

export function useMarkets(): readonly Market[] {
  return useContext(MarketsContext)?.markets ?? [];
}
