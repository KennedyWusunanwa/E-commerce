import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportScreen } from "./components/report-screen";
import { getAnalyticsReport } from "@repo/core/actions/analytics";
import { buildAdminMetadata, getAdminLocale } from "@repo/core/lib/admin-locale";
import { requirePermission } from "@repo/core/lib/auth";
import { getAdminDictionary } from "@repo/core/lib/i18n";
import { query_keys } from "@repo/core/lib/query-keys";
import { report_filters_schema } from "@repo/core/lib/reports";
import { Skeleton } from "@repo/ui/components/ui/skeleton";

export async function generateMetadata(): Promise<Metadata> {
  const dictionary = await getAdminDictionary(await getAdminLocale());
  return buildAdminMetadata(dictionary.analytics.reports.title);
}

export default async function ReportsPage({ searchParams }: PageProps<"/analytics/reports">) {
  const lang = await getAdminLocale();
  await requirePermission("analytics.view");
  const filters = report_filters_schema.parse(await searchParams);
  const query_client = new QueryClient();
  const [dictionary, report] = await Promise.all([getAdminDictionary(lang), getAnalyticsReport(filters)]);
  if (report.ok) query_client.setQueryData(query_keys.analytics_report(filters), report.data);

  return (
    <HydrationBoundary state={dehydrate(query_client)}>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ReportScreen lang={lang} dictionary={dictionary.analytics} errors={dictionary.errors} />
      </Suspense>
    </HydrationBoundary>
  );
}
