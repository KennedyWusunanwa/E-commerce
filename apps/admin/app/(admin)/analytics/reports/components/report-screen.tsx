"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DownloadIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { formatDay, RangePicker, rangeParams } from "../../components/range-picker";
import { SectionCard } from "@repo/admin-ui/components/detail-layout";
import { Page } from "@repo/admin-ui/components/page";
import { getAnalyticsReport } from "@repo/core/actions/analytics";
import { errorText, unwrap } from "@repo/core/lib/action-result";
import type { AnalyticsFilters } from "@repo/core/lib/analytics";
import type { AdminDictionary } from "@repo/core/lib/i18n";
import { query_keys } from "@repo/core/lib/query-keys";
import {
  CHANNEL_KEYS,
  columnKind,
  REPORT_TYPES,
  report_filters_schema,
  type ReportColumnKey,
  type ReportFilters,
  type ReportRow,
} from "@repo/core/lib/reports";
import { toCsv } from "@repo/core/lib/utils/csv";
import { formatCurrency } from "@repo/core/lib/utils/format";
import { cn } from "@repo/ui/lib/utils";
import { Button } from "@repo/ui/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@repo/ui/components/ui/native-select";
import { Skeleton } from "@repo/ui/components/ui/skeleton";

type ReportScreenProps = {
  lang: string;
  dictionary: AdminDictionary["analytics"];
  errors: AdminDictionary["errors"];
};

type Text = AdminDictionary["analytics"]["reports"];

export function ReportScreen({ lang, dictionary, errors }: ReportScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const search_params = useSearchParams();
  const filters = report_filters_schema.parse(Object.fromEntries(search_params));
  const report = useQuery({
    queryKey: query_keys.analytics_report(filters),
    queryFn: async () => unwrap(await getAnalyticsReport(filters)),
    placeholderData: keepPreviousData,
  });
  const text = dictionary.reports;
  const data = report.data;

  function setFilters(next: ReportFilters) {
    const params = rangeParams(next);
    if (next.report !== "sales_by_product") params.set("report", next.report);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const range_filters: AnalyticsFilters = { range: filters.range, from: filters.from, to: filters.to };
  const format = (column: ReportColumnKey, value: number | undefined) =>
    formatValue(column, value ?? 0, data?.currency ?? "EUR", lang);
  const label = (row: ReportRow) => rowLabel(row, text, lang);

  function exportCsv() {
    if (!data) return;
    const header = [text.first_column[filters.report], ...data.columns.map((column) => text.columns[column])];
    const rows = data.rows.map((row) => [
      row.detail ? `${label(row)} (${row.detail})` : label(row),
      // Raw numbers (money in units, rates as fractions) so spreadsheets can sum them.
      ...data.columns.map((column) => csvValue(column, row.values[column] ?? 0)),
    ]);
    const totals = data.totals;
    if (totals) {
      rows.push([
        text.total,
        ...data.columns.map((column) => (totals[column] === undefined ? "" : csvValue(column, totals[column]))),
      ]);
    }
    const url = URL.createObjectURL(new Blob([toCsv([header, ...rows])], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${filters.report}-${data.from_date}-${data.to_date}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Page
      title={text.title}
      subtitle={text.subtitle}
      back={{ href: "/analytics", label: text.back }}
      width="full"
      secondary_actions={
        <RangePicker
          filters={range_filters}
          from_date={data?.from_date ?? ""}
          to_date={data?.to_date ?? ""}
          dictionary={dictionary}
          onChange={(range) => setFilters({ ...filters, ...range })}
        />
      }
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <nav aria-label={text.report} className="lg:w-60 lg:shrink-0">
          {/* A select on small screens, a list next to the table on large ones. */}
          <NativeSelect
            aria-label={text.report}
            className="w-full lg:hidden"
            value={filters.report}
            onChange={(event) => {
              const next = REPORT_TYPES.find((type) => type === event.target.value);
              if (next) setFilters({ ...filters, report: next });
            }}
          >
            {REPORT_TYPES.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {text.types[type]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <ul className="hidden flex-col gap-0.5 lg:flex">
            {REPORT_TYPES.map((type) => (
              <li key={type}>
                <button
                  type="button"
                  aria-current={type === filters.report ? "page" : undefined}
                  className={cn(
                    "hover:bg-muted w-full rounded-md px-3 py-1.5 text-left text-sm",
                    type === filters.report && "bg-muted font-medium",
                  )}
                  onClick={() => setFilters({ ...filters, report: type })}
                >
                  {text.types[type]}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 flex-1">
          <SectionCard
            title={text.types[filters.report]}
            description={
              data
                ? `${text.descriptions[filters.report]} ${dictionary.period
                    .replace("{from}", formatDay(data.from_date, lang))
                    .replace("{to}", formatDay(data.to_date, lang))
                    .replace("{zone}", data.time_zone)}`
                : text.descriptions[filters.report]
            }
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!data || data.rows.length === 0}
                onClick={exportCsv}
              >
                <DownloadIcon aria-hidden />
                {text.export}
              </Button>
            }
          >
            {report.isError && <p className="text-destructive text-sm">{errorText(errors, report.error)}</p>}
            {!data ? (
              <Skeleton className="h-64 rounded-lg" />
            ) : data.rows.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">{text.empty}</p>
            ) : (
              <div className={cn("overflow-x-auto transition-opacity", report.isFetching && "opacity-60")}>
                <table className="w-full text-sm">
                  <thead className="text-muted-foreground text-left text-xs">
                    <tr>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {text.first_column[filters.report]}
                      </th>
                      {data.columns.map((column) => (
                        <th key={column} scope="col" className="py-2 pl-3 text-right font-medium">
                          {text.columns[column]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row) => (
                      <tr key={row.id} className="border-t">
                        <th scope="row" className="max-w-40 py-2 pr-3 text-left font-normal sm:max-w-xs">
                          <span className="block truncate">{label(row)}</span>
                          {row.detail && (
                            <span className="text-muted-foreground block truncate text-xs">{row.detail}</span>
                          )}
                        </th>
                        {data.columns.map((column) => (
                          <td key={column} className="py-2 pl-3 text-right whitespace-nowrap tabular-nums">
                            {format(column, row.values[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  {data.totals && (
                    <tfoot>
                      <tr className="border-t font-medium">
                        <th scope="row" className="py-2 pr-3 text-left">
                          {text.total}
                        </th>
                        {data.columns.map((column) => (
                          <td key={column} className="py-2 pl-3 text-right whitespace-nowrap tabular-nums">
                            {data.totals?.[column] === undefined ? "" : format(column, data.totals[column])}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </Page>
  );
}

function formatValue(column: ReportColumnKey, value: number, currency: string, lang: string): string {
  const kind = columnKind(column);
  if (kind === "money") return formatCurrency(value, currency, lang);
  if (kind === "percent") return new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 1 }).format(value);
  return new Intl.NumberFormat(lang).format(value);
}

function csvValue(column: ReportColumnKey, value: number): string {
  const kind = columnKind(column);
  if (kind === "money") return (value / 100).toFixed(2);
  if (kind === "percent") return value.toFixed(4);
  return String(value);
}

function rowLabel(row: ReportRow, text: Text, lang: string): string {
  switch (row.label_kind) {
    case "channel": {
      const key = CHANNEL_KEYS.find((channel) => channel === row.label);
      return key ? text.channels[key] : row.label;
    }
    case "country":
      return row.label ? countryName(row.label, lang) : text.no_country;
    case "customer_type":
      return row.label === "returning" ? text.customer_types.returning : text.customer_types.new;
    case "funnel_step":
      return row.label === "contact"
        ? text.funnel_steps.contact
        : row.label === "completed"
          ? text.funnel_steps.completed
          : text.funnel_steps.started;
    default:
      return row.label;
  }
}

function countryName(code: string, lang: string): string {
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code;
  } catch {
    // Not a valid region code: shown as stored.
    return code;
  }
}

