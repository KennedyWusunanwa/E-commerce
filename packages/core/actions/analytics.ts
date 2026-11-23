"use server";

import { failFrom } from "@repo/core/backend/fail-from";
import { getBackend } from "@repo/core/backend/index";
import { ok, type ActionResult } from "@repo/core/lib/action-result";
import {
  analytics_filters_schema,
  computeAnalytics,
  resolveRange,
  toBaseItem,
  toBaseOrder,
  type AnalyticsFilters,
  type AnalyticsResult,
} from "@repo/core/lib/analytics";
import { authorize } from "@repo/core/lib/auth";
import type { LocalizedText } from "@repo/core/lib/localized";
import {
  computeReport,
  orderDiscounts,
  report_filters_schema,
  type ReportFilters,
  type ReportTable,
} from "@repo/core/lib/reports";
import { getSiteSettings } from "@repo/core/lib/site-settings-server";

export type AnalyticsView = AnalyticsResult & {
  currency: string;
  time_zone: string;
  category_names: Record<string, LocalizedText>;
  discount_codes: Record<string, string>;
};

export async function getAnalytics(input: Partial<AnalyticsFilters>): Promise<ActionResult<AnalyticsView>> {
  const auth = await authorize("analytics.view", "view analytics");
  if (!auth.ok) return auth;
  const filters = analytics_filters_schema.parse(input);
  try {
    const settings = await getSiteSettings();
    const time_zone = settings.TIMEZONE;
    const range = resolveRange(filters, time_zone);
    const { reports, catalog, checkout } = getBackend();
    // Everything in the store currency (orders in a market's currency are converted back).
    const [orders, previous_orders, items, checkouts, previous_checkouts, categories] = await Promise.all([
      reports.analyticsOrders(range.from, range.to).then((list) => list.map(toBaseOrder)),
      reports.analyticsOrders(range.previous_from, range.previous_to).then((list) => list.map(toBaseOrder)),
      reports.analyticsItems(range.from, range.to).then((list) => list.map(toBaseItem)),
      reports.checkoutsBetween(range.from, range.to),
      reports.checkoutsBetween(range.previous_from, range.previous_to),
      catalog.listCategories(),
    ]);
    const emails = (list: typeof orders) => [...new Set(list.map((order) => order.email).filter(Boolean))];
    const [returning, previous_returning] = await Promise.all([
      reports.emailsWithOrdersBefore(range.from, emails(orders)),
      reports.emailsWithOrdersBefore(range.previous_from, emails(previous_orders)),
    ]);
    const result = computeAnalytics({
      range,
      time_zone,
      orders,
      previous_orders,
      items,
      returning: new Set(returning),
      previous_returning: new Set(previous_returning),
      checkouts,
      previous_checkouts,
    });
    const codes = await Promise.all(
      result.discounts.map(
        async (entry) => [entry.discount_code, (await checkout.getDiscountCode(entry.discount_code)) ?? "—"] as const,
      ),
    );
    return ok({
      ...result,
      currency: settings.CURRENCY,
      time_zone,
      category_names: Object.fromEntries(categories.map((category) => [category.id, category.name])),
      discount_codes: Object.fromEntries(codes),
    });
  } catch (error) {
    return failFrom(error, "analytics", "getAnalytics");
  }
}

export type AnalyticsReportView = ReportTable & {
  currency: string;
  time_zone: string;
  from_date: string;
  to_date: string;
};

const NO_CHECKOUTS = { started: 0, with_contact: 0, completed: 0 };

// One report of Analytics → Reports. Each report fetches only what it needs.
export async function getAnalyticsReport(input: Partial<ReportFilters>): Promise<ActionResult<AnalyticsReportView>> {
  const auth = await authorize("analytics.view", "view an analytics report");
  if (!auth.ok) return auth;
  const filters = report_filters_schema.parse(input);
  try {
    const settings = await getSiteSettings();
    const time_zone = settings.TIMEZONE;
    const range = resolveRange(filters, time_zone);
    const { reports, checkout } = getBackend();
    const report = filters.report;
    const needs_items = report === "sales_by_product" || report === "sales_by_variant";
    const needs_orders = !needs_items && report !== "checkout_funnel";
    const [orders, items, checkouts] = await Promise.all([
      // In the store currency (orders in a market's currency are converted back).
      needs_orders ? reports.analyticsOrders(range.from, range.to).then((list) => list.map(toBaseOrder)) : [],
      needs_items ? reports.analyticsItems(range.from, range.to).then((list) => list.map(toBaseItem)) : [],
      report === "checkout_funnel" ? reports.checkoutsBetween(range.from, range.to) : NO_CHECKOUTS,
    ]);
    const ordered_before =
      report === "new_vs_returning"
        ? await reports.emailsWithOrdersBefore(range.from, [
            ...new Set(orders.map((order) => order.email).filter(Boolean)),
          ])
        : [];
    // Labels for discounts saved before each order kept its own discount lines.
    const code_ids =
      report === "sales_by_discount"
        ? [
            ...new Set(
              orders.flatMap((order) => orderDiscounts(order).filter((line) => !line.label).map((line) => line.id)),
            ),
          ]
        : [];
    const code_labels = Object.fromEntries(
      await Promise.all(code_ids.map(async (id) => [id, (await checkout.getDiscountCode(id)) ?? ""] as const)),
    );
    const table = computeReport({
      report,
      orders,
      items,
      ordered_before: new Set(ordered_before),
      checkouts,
      code_labels,
    });
    return ok({
      ...table,
      currency: settings.CURRENCY,
      time_zone,
      from_date: range.from_date,
      to_date: range.to_date,
    });
  } catch (error) {
    return failFrom(error, "analytics", "getAnalyticsReport");
  }
}
