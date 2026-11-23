import { z } from "zod";

import type { AnalyticsItem, AnalyticsOrder, CheckoutCounts } from "@repo/core/backend/types";
import { analytics_filters_schema } from "@repo/core/lib/analytics";
import { attributionSummary, parseAttribution } from "@repo/core/lib/tracking/attribution";

// Analytics → Reports: one table per report over the analytics date range.
// Pure: the action fetches, this computes, so every backend gives the same numbers.

export const REPORT_TYPES = [
  "sales_by_product",
  "sales_by_variant",
  "sales_by_channel",
  "sales_by_discount",
  "sales_by_country",
  "new_vs_returning",
  "checkout_funnel",
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const report_filters_schema = analytics_filters_schema.extend({
  report: z.enum(REPORT_TYPES).catch("sales_by_product"),
});
export type ReportFilters = z.infer<typeof report_filters_schema>;

export const REPORT_COLUMNS = [
  "quantity",
  "orders",
  "customers",
  "sessions",
  "sales",
  "discounts",
  "average_order",
  "share",
  "conversion",
] as const;
export type ReportColumnKey = (typeof REPORT_COLUMNS)[number];
export type ReportColumnKind = "count" | "money" | "percent";

const COLUMN_KIND: Record<ReportColumnKey, ReportColumnKind> = {
  quantity: "count",
  orders: "count",
  customers: "count",
  sessions: "count",
  sales: "money",
  discounts: "money",
  average_order: "money",
  share: "percent",
  conversion: "percent",
};

export function columnKind(column: ReportColumnKey): ReportColumnKind {
  return COLUMN_KIND[column];
}

// How the first cell is shown: plain text, or a key the screen translates / formats.
export type ReportLabelKind = "text" | "channel" | "country" | "customer_type" | "funnel_step";

export type ReportRow = {
  id: string;
  label: string;
  label_kind: ReportLabelKind;
  // Variant and SKU under the product title.
  detail: string;
  values: Partial<Record<ReportColumnKey, number>>;
};

export type ReportTable = {
  columns: ReportColumnKey[];
  rows: ReportRow[];
  // Sums of the count and money columns (null for reports where a total means nothing).
  totals: Partial<Record<ReportColumnKey, number>> | null;
};

// Channel keys the screen translates; any other channel is a traffic source shown as is.
export const CHANNEL_KEYS = ["direct", "draft_orders"] as const;

const COUNTED = (order: AnalyticsOrder) => order.status !== "cancelled" && order.status !== "refunded";
const netSales = (order: AnalyticsOrder) => order.total - order.refunded_total;

// Where an order came from: draft orders, then UTM source / ad click, then the referring site.
export function orderChannel(order: Pick<AnalyticsOrder, "attribution" | "is_draft">): string {
  if (order.is_draft) return "draft_orders";
  const attribution = parseAttribution(order.attribution);
  const source = attributionSummary(attribution).source.trim().toLowerCase();
  if (source) return source;
  if (attribution.referrer) {
    try {
      return new URL(attribution.referrer).hostname.replace(/^www\./, "");
    } catch {
      // Not a URL: counted as direct.
    }
  }
  return "direct";
}

type AppliedLine = { id: string; label: string; amount: number };

const applied_lines_schema = z.array(
  z.object({ id: z.string().catch(""), label: z.string().catch(""), amount: z.number().catch(0) }),
);

// The discounts an order used. Orders from before stacking only have the code id.
export function orderDiscounts(order: AnalyticsOrder): AppliedLine[] {
  const parsed = applied_lines_schema.safeParse(order.applied_discounts);
  const lines = parsed.success ? parsed.data.filter((line) => line.id && line.amount > 0) : [];
  if (lines.length > 0) return lines;
  return order.discount_code && order.discount_total > 0
    ? [{ id: order.discount_code, label: "", amount: order.discount_total }]
    : [];
}

type Group = { label: string; detail: string; label_kind: ReportLabelKind; orders: Set<string>; emails: Set<string> };

function withShare(rows: ReportRow[], total: number): ReportRow[] {
  return rows.map((row) => ({
    ...row,
    values: { ...row.values, share: total > 0 ? (row.values.sales ?? 0) / total : 0 },
  }));
}

function sumColumns(rows: ReportRow[], columns: ReportColumnKey[]): Partial<Record<ReportColumnKey, number>> {
  const totals: Partial<Record<ReportColumnKey, number>> = {};
  for (const column of columns) {
    if (COLUMN_KIND[column] === "percent" || column === "average_order") continue;
    totals[column] = rows.reduce((sum, row) => sum + (row.values[column] ?? 0), 0);
  }
  return totals;
}

function itemReport(items: AnalyticsItem[], by_variant: boolean): ReportTable {
  const groups = new Map<string, Group & { quantity: number; sales: number }>();
  for (const item of items) {
    const key = by_variant
      ? item.variant_id || `${item.title}|${item.variant_label}`
      : item.product || `title:${item.title}`;
    const group = groups.get(key) ?? {
      label: item.title,
      detail: by_variant ? [item.variant_label, item.sku].filter(Boolean).join(" · ") : "",
      label_kind: "text",
      orders: new Set<string>(),
      emails: new Set<string>(),
      quantity: 0,
      sales: 0,
    };
    group.quantity += item.quantity;
    group.sales += item.line_total;
    group.orders.add(item.order_id);
    groups.set(key, group);
  }
  const rows: ReportRow[] = [...groups.entries()].map(([id, group]) => ({
    id,
    label: group.label,
    label_kind: group.label_kind,
    detail: group.detail,
    values: { quantity: group.quantity, orders: group.orders.size, sales: group.sales },
  }));
  const total = rows.reduce((sum, row) => sum + (row.values.sales ?? 0), 0);
  const columns: ReportColumnKey[] = ["quantity", "orders", "sales", "share"];
  const sorted = withShare(rows, total).sort((a, b) => (b.values.sales ?? 0) - (a.values.sales ?? 0));
  // An order with several products is in several rows, so the total counts each once.
  return {
    columns,
    rows: sorted,
    totals: { ...sumColumns(sorted, columns), orders: new Set(items.map((item) => item.order_id)).size },
  };
}

// Orders grouped by a key: orders, customers, sales, average order, share of sales.
function orderReport(
  orders: AnalyticsOrder[],
  key_of: (order: AnalyticsOrder) => string,
  label_kind: ReportLabelKind,
): ReportTable {
  const groups = new Map<string, Group & { sales: number }>();
  for (const order of orders) {
    const key = key_of(order);
    const group = groups.get(key) ?? {
      label: key,
      detail: "",
      label_kind,
      orders: new Set<string>(),
      emails: new Set<string>(),
      sales: 0,
    };
    group.orders.add(order.id);
    if (order.email) group.emails.add(order.email);
    group.sales += netSales(order);
    groups.set(key, group);
  }
  const rows: ReportRow[] = [...groups.entries()].map(([id, group]) => ({
    id,
    label: group.label,
    label_kind: group.label_kind,
    detail: "",
    values: {
      orders: group.orders.size,
      customers: group.emails.size,
      sales: group.sales,
      average_order: group.orders.size > 0 ? Math.round(group.sales / group.orders.size) : 0,
    },
  }));
  const total = rows.reduce((sum, row) => sum + (row.values.sales ?? 0), 0);
  const columns: ReportColumnKey[] = ["orders", "customers", "sales", "average_order", "share"];
  const sorted = withShare(rows, total).sort((a, b) => (b.values.sales ?? 0) - (a.values.sales ?? 0));
  const totals = sumColumns(sorted, columns);
  // Customers can be in several rows, so the total counts each once.
  totals.customers = new Set(orders.map((order) => order.email).filter(Boolean)).size;
  return { columns, rows: sorted, totals };
}

function discountReport(orders: AnalyticsOrder[], code_labels: Record<string, string>): ReportTable {
  const groups = new Map<string, { label: string; orders: number; discounts: number; sales: number }>();
  for (const order of orders) {
    for (const line of orderDiscounts(order)) {
      const group = groups.get(line.id) ?? {
        label: line.label || code_labels[line.id] || line.id,
        orders: 0,
        discounts: 0,
        sales: 0,
      };
      group.orders += 1;
      group.discounts += line.amount;
      group.sales += netSales(order);
      groups.set(line.id, group);
    }
  }
  const columns: ReportColumnKey[] = ["orders", "discounts", "sales"];
  const rows: ReportRow[] = [...groups.entries()]
    .map(([id, group]) => ({
      id,
      label: group.label,
      label_kind: "text" as const,
      detail: "",
      values: { orders: group.orders, discounts: group.discounts, sales: group.sales },
    }))
    .sort((a, b) => (b.values.orders ?? 0) - (a.values.orders ?? 0));
  // An order with two discounts is in two rows, so only the discount amounts add up.
  return { columns, rows, totals: { discounts: rows.reduce((sum, row) => sum + (row.values.discounts ?? 0), 0) } };
}

// New = the customer's first order ever; returning = they had ordered before (in or before the range).
function customerTypeReport(orders: AnalyticsOrder[], ordered_before: Set<string>): ReportTable {
  const seen = new Set(ordered_before);
  const sorted = [...orders].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const types = new Map<string, "new" | "returning">();
  for (const order of sorted) {
    types.set(order.id, order.email && seen.has(order.email) ? "returning" : "new");
    if (order.email) seen.add(order.email);
  }
  const table = orderReport(sorted, (order) => types.get(order.id) ?? "new", "customer_type");
  // Always both rows, new first.
  const rows = (["new", "returning"] as const).map(
    (type) =>
      table.rows.find((row) => row.id === type) ?? {
        id: type,
        label: type,
        label_kind: "customer_type" as const,
        detail: "",
        values: { orders: 0, customers: 0, sales: 0, average_order: 0, share: 0 },
      },
  );
  return { ...table, rows };
}

function funnelReport(checkouts: CheckoutCounts): ReportTable {
  const steps = [
    ["started", checkouts.started],
    ["contact", checkouts.with_contact],
    ["completed", checkouts.completed],
  ] as const;
  return {
    columns: ["sessions", "conversion"],
    rows: steps.map(([step, count]) => ({
      id: step,
      label: step,
      label_kind: "funnel_step",
      detail: "",
      values: { sessions: count, conversion: checkouts.started > 0 ? count / checkouts.started : 0 },
    })),
    totals: null,
  };
}

export function computeReport(input: {
  report: ReportType;
  orders: AnalyticsOrder[];
  items: AnalyticsItem[];
  // Emails (lower case) that ordered before the range.
  ordered_before: Set<string>;
  checkouts: CheckoutCounts;
  // Discount code id → code, for orders saved before discount labels.
  code_labels: Record<string, string>;
}): ReportTable {
  const counted = input.orders.filter(COUNTED);
  switch (input.report) {
    case "sales_by_product":
      return itemReport(input.items, false);
    case "sales_by_variant":
      return itemReport(input.items, true);
    case "sales_by_channel":
      return orderReport(counted, orderChannel, "channel");
    case "sales_by_discount":
      return discountReport(counted, input.code_labels);
    case "sales_by_country":
      return orderReport(counted, (order) => order.country, "country");
    case "new_vs_returning":
      return customerTypeReport(counted, input.ordered_before);
    case "checkout_funnel":
      return funnelReport(input.checkouts);
    default:
      return { columns: [], rows: [], totals: null };
  }
}
