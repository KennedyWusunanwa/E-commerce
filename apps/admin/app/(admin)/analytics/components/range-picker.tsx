"use client";

import { ANALYTICS_RANGES, type AnalyticsFilters } from "@repo/core/lib/analytics";
import type { AdminDictionary } from "@repo/core/lib/i18n";
import { formatDate } from "@repo/core/lib/utils/format";
import { Input } from "@repo/ui/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@repo/ui/components/ui/native-select";

type RangePickerProps = {
  filters: AnalyticsFilters;
  // The dates the current range resolved to, used as the start of a custom range.
  from_date: string;
  to_date: string;
  dictionary: AdminDictionary["analytics"];
  onChange: (filters: AnalyticsFilters) => void;
};

// The date range of Analytics and its reports (kept in the URL by the screens).
export function RangePicker({ filters, from_date, to_date, dictionary, onChange }: RangePickerProps) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <NativeSelect
        aria-label={dictionary.range}
        value={filters.range}
        onChange={(event) => {
          const range = ANALYTICS_RANGES.find((item) => item === event.target.value) ?? "last_30";
          onChange({
            range,
            from: range === "custom" ? from_date : "",
            to: range === "custom" ? to_date : "",
          });
        }}
      >
        {ANALYTICS_RANGES.map((range) => (
          <NativeSelectOption key={range} value={range}>
            {dictionary.ranges[range]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {filters.range === "custom" && (
        <>
          <Input
            type="date"
            aria-label={dictionary.from}
            value={filters.from}
            className="h-9 w-40"
            onChange={(event) => onChange({ ...filters, from: event.target.value })}
          />
          <Input
            type="date"
            aria-label={dictionary.to}
            value={filters.to}
            className="h-9 w-40"
            onChange={(event) => onChange({ ...filters, to: event.target.value })}
          />
        </>
      )}
    </div>
  );
}

// The range's query params ("last_30" is the default and stays out of the URL).
export function rangeParams(filters: AnalyticsFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.range !== "last_30") params.set("range", filters.range);
  if (filters.range === "custom") {
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
  }
  return params;
}

// A calendar day ("2026-10-10") in the admin's language; noon UTC so no time zone moves it.
export function formatDay(day: string, lang: string): string {
  return formatDate(`${day}T12:00:00Z`, lang, "UTC");
}
