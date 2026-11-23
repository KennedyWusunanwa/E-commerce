import { i18nRouter } from "next-i18n-router";
import type { NextRequest } from "next/server";

import i18n_config, { LOCALE_COOKIE } from "@repo/core/i18nConfig";
import { publishedLocales, storeLocales } from "@repo/core/lib/languages";
import { detectLocale, visitorCountry } from "@repo/core/lib/locale/detect-locale";
import { MARKET_COOKIE, marketForCountry } from "@repo/core/lib/schemas/markets";
import { primaryDomainRedirect } from "@repo/core/lib/primary-domain";
import { hasSessionCookie, updateSession } from "@repo/core/backend/proxy";
import { getProxySetting } from "@repo/core/lib/site-settings-proxy";
import { captureTracking } from "@repo/core/lib/tracking/capture-tracking";

// 0. Primary domain (Settings → Domains): other public hostnames get a 301 to it.
// 1. Locale routing. A URL without a locale goes to the visitor's saved choice, else their
//    country (host header or IP lookup), else browser language, else the DEFAULT_LOCALE setting.
// 2. Session refresh, only when an auth cookie exists. No permission decisions here.
// 3. Tracking capture: ad params (UTM, click ids) go into the "utm" cookie for 90 days.
// 4. Markets: a first visit's country goes into the "market" cookie (prices and checkout currency).
export async function proxy(request: NextRequest) {
  const redirect = primaryDomainRedirect(request, await getProxySetting("PRIMARY_DOMAIN_STORE"));
  if (redirect) return redirect;

  const [languages, stored_default, markets] = await Promise.all([
    getProxySetting("LANGUAGES"),
    getProxySetting("DEFAULT_LOCALE"),
    getProxySetting("MARKETS"),
  ]);
  // Every store language is routed (unpublished ones can be previewed by URL); visitors are only
  // sent to published ones.
  const locales = storeLocales(languages);
  const published = publishedLocales(languages);
  const default_locale = published.includes(stored_default) ? stored_default : (published[0] ?? stored_default);

  // Only first visits without a locale need detection; it may call the IP lookup.
  const needs_detection = !hasLocalePrefix(request.nextUrl.pathname, locales) && !hasSavedLocale(request, published);
  // The country is looked up once: for the language and, when the store has markets, the currency.
  const saved_country = request.cookies.get(MARKET_COOKIE)?.value ?? "";
  const has_saved_country = /^[A-Z]{2}$/.test(saved_country);
  const needs_country = !has_saved_country && (needs_detection || markets.length > 0);
  const country = has_saved_country ? saved_country : needs_country ? await visitorCountry(request) : "";
  const detected_locale = needs_detection
    ? await detectLocale(request, default_locale, published, {
        country,
        market_locale: marketForCountry(markets, country)?.locale ?? "",
      })
    : default_locale;

  const response = i18nRouter(request, {
    ...i18n_config,
    locales,
    defaultLocale: default_locale,
    localeDetector: () => detected_locale,
  });

  captureTracking(request, response);
  // Readable by the page (not httpOnly): prices are converted on the visitor's device.
  if (markets.length > 0 && country && !has_saved_country) {
    response.cookies.set(MARKET_COOKIE, country, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  if (hasSessionCookie(request)) await updateSession(request, response);

  return response;
}

function hasLocalePrefix(pathname: string, locales: readonly string[]): boolean {
  return locales.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`));
}

function hasSavedLocale(request: NextRequest, published: readonly string[]): boolean {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value ?? "";
  return published.includes(saved);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)"],
};
