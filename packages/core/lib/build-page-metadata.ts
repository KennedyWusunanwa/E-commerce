import "server-only";

import type { Metadata } from "next";

import { SITE_URL } from "@repo/core/lib/site-config";
import { publishedLocales } from "@repo/core/lib/languages";
import { getSiteSetting } from "@repo/core/lib/site-settings-server";

type PageMetadataInput = {
  lang: string;
  // Path after the locale, starting with "/" ("" for the home page).
  path: string;
  title?: string;
  description?: string;
  is_private?: boolean;
};

// Canonical, hreflang for every locale and OpenGraph, with the site name from settings.
export async function buildPageMetadata({
  lang,
  path,
  title,
  description,
  is_private,
}: PageMetadataInput): Promise<Metadata> {
  const site_name = await getSiteSetting("SITE_NAME");
  const favicon_url = await getSiteSetting("SITE_FAVICON_URL");
  const social_image_url = await getSiteSetting("SITE_SOCIAL_IMAGE_URL");
  // hreflang for the published languages only: unpublished ones aren't meant to be found yet.
  const published = publishedLocales(await getSiteSetting("LANGUAGES"));
  const languages = Object.fromEntries(published.map((locale) => [locale, `${SITE_URL}/${locale}${path}`]));
  const full_title = title ? `${title} | ${site_name}` : site_name;

  return {
    title: full_title,
    description,
    icons: { icon: favicon_url || "/store-icon.svg" },
    alternates: { canonical: `${SITE_URL}/${lang}${path}`, languages },
    openGraph: {
      title: full_title,
      description,
      siteName: site_name,
      url: `${SITE_URL}/${lang}${path}`,
      locale: lang,
      type: "website",
      images: social_image_url
        ? [{ url: social_image_url, alt: site_name }]
        : [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: site_name }],
    },
    robots: is_private ? { index: false, follow: false } : undefined,
  };
}
