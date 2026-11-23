import { z } from "zod";

import { COUNTRY_CODES } from "@repo/core/lib/locale/countries";
import { locale_code_schema, localized_text_schema } from "@repo/core/lib/localized";

// Settings → Markets: groups of countries that see and pay prices in their own currency.
// Prices are stored in the store currency (CURRENCY) and converted with the market's manual rate.
// Pure and browser-safe: the store converts prices on the visitor's device, the checkout on the server.

export const MARKET_ROUNDINGS = ["none", "whole", "99", "95"] as const;
export type MarketRounding = (typeof MARKET_ROUNDINGS)[number];

// Currencies without two decimals: amounts are integer cents everywhere, so they're not offered.
const NOT_TWO_DECIMALS = new Set([
  "BHD", "BIF", "CLF", "CLP", "DJF", "GNF", "IQD", "ISK", "JOD", "JPY", "KMF", "KRW", "KWD", "LYD",
  "OMR", "PYG", "RWF", "TND", "UGX", "UYI", "UYW", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export function isMarketCurrency(code: string): boolean {
  return /^[A-Z]{3}$/.test(code) && !NOT_TWO_DECIMALS.has(code);
}

export const market_schema = z.object({
  id: z.string().min(1).max(50),
  name: localized_text_schema,
  countries: z.array(z.enum(COUNTRY_CODES)).min(1).max(300),
  currency: z.string().refine(isMarketCurrency, "currency"),
  // 1 unit of the store currency = `rate` units of this currency.
  rate: z.number().positive().max(1_000_000),
  // Applied to product prices only (shipping, fees and discounts are converted exactly).
  rounding: z.enum(MARKET_ROUNDINGS),
  // Language for visitors from these countries who haven't picked one ("" = the usual detection).
  locale: z.union([locale_code_schema, z.literal("")]),
  is_active: z.boolean(),
});
export type Market = z.infer<typeof market_schema>;

// A country belongs to one market at most.
export const markets_schema = z
  .array(market_schema)
  .max(50)
  .refine((markets) => {
    const countries = markets.flatMap((market) => market.countries);
    return new Set(countries).size === countries.length;
  }, "duplicate_country");

// The visitor's country (ISO code), set by the store proxy and the country picker.
export const MARKET_COOKIE = "market";

// How amounts are shown and charged for one visitor or checkout.
export type PriceContext = {
  currency: string;
  // 1 = the store currency.
  rate: number;
  rounding: MarketRounding;
};

export function baseContext(currency: string): PriceContext {
  return { currency, rate: 1, rounding: "none" };
}

// The active market a country belongs to, if any.
export function marketForCountry(markets: readonly Market[], country: string): Market | null {
  const code = country.toUpperCase();
  return markets.find((market) => market.is_active && market.countries.some((item) => item === code)) ?? null;
}

export function priceContextFor(markets: readonly Market[], base_currency: string, country: string): PriceContext {
  const market = country ? marketForCountry(markets, country) : null;
  if (!market || (market.currency === base_currency && market.rate === 1)) return baseContext(base_currency);
  return { currency: market.currency, rate: market.rate, rounding: market.rounding };
}

// A product price in the context's currency, rounded the market's way.
export function convertPrice(cents: number, context: PriceContext): number {
  if (context.rate === 1 && context.rounding === "none") return cents;
  const exact = Math.round(cents * context.rate);
  if (exact === 0 || context.rounding === "none") return exact;
  if (context.rounding === "whole") return Math.ceil(exact / 100) * 100;
  // Up to the next amount ending in .99 / .95 (12.30 → 12.99, 12.00 → 12.99, 11.99 stays).
  const ending = context.rounding === "99" ? 1 : 5;
  return Math.ceil((exact + ending) / 100) * 100 - ending;
}

// Any other amount (shipping, fees, thresholds, fixed discounts): converted exactly.
export function convertAmount(cents: number, context: PriceContext): number {
  return context.rate === 1 ? cents : Math.round(cents * context.rate);
}

// Back to the store currency (analytics and reports).
export function toBaseAmount(cents: number, rate: number): number {
  return rate > 0 && rate !== 1 ? Math.round(cents / rate) : cents;
}
