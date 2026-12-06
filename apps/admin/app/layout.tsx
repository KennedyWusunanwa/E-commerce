import "@/app/globals.css";

import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Manrope } from "next/font/google";

import { Toaster } from "@repo/ui/components/ui/sonner";
import { buildAdminMetadata, getAdminLocale } from "@repo/core/lib/admin-locale";
import { getAdminDictionary } from "@repo/core/lib/i18n";
import { getSiteSetting } from "@repo/core/lib/site-settings-server";
import { QueryProvider } from "@repo/core/providers/query-provider";
import { StoreLanguagesProvider } from "@repo/core/providers/store-languages";
import { ThemeProvider } from "@repo/core/providers/theme-provider";

// The same faces as the store: IBM Plex Sans for the interface, IBM Plex Mono for codes and
// figures (font-mono), Manrope for titles (font-display).
const plex_sans = IBM_Plex_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const plex_mono = IBM_Plex_Mono({ variable: "--font-mono-face", subsets: ["latin"], weight: ["400", "500"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  return buildAdminMetadata();
}

// The admin's root layout. Its language is the staff member's choice (lib/admin-locale.ts).
export default async function AdminRootLayout({ children }: LayoutProps<"/">) {
  const lang = await getAdminLocale();

  const [dictionary, is_maintenance, languages] = await Promise.all([
    getAdminDictionary(lang),
    getSiteSetting("MAINTENANCE_MODE"),
    getSiteSetting("LANGUAGES"),
  ]);

  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={`${plex_sans.variable} ${plex_mono.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="bg-background text-foreground flex min-h-full flex-col">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <QueryProvider>
            <StoreLanguagesProvider languages={languages}>
              {is_maintenance && (
                <div role="status" className="bg-primary text-primary-foreground px-4 py-2 text-center text-sm">
                  {dictionary.maintenance.notice}
                </div>
              )}
              {children}
            </StoreLanguagesProvider>
            <Toaster richColors position="top-center" />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
