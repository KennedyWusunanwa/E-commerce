import "server-only";

import { BackendError } from "@repo/core/backend/errors";
import { getBackend } from "@repo/core/backend/index";
import { placeSessionOrder } from "@repo/core/lib/checkout/place-order";
import { sendOrderEmails } from "@repo/core/lib/email/order-emails";
import {
  PaystackError,
  refundPaystackPayment,
  verifyPaystackPayment,
  type PaystackTransaction,
} from "@repo/core/lib/paystack/paystack-server";
import { reportError } from "@repo/core/lib/server-log";
import { getSiteSettings } from "@repo/core/lib/site-settings-server";

// "paid": the order exists. "pending": Paystack hasn't finished (the customer is still paying, or
// we should be asked again). "failed": the payment didn't go through; the checkout is still open.
export type PaystackOutcome = "paid" | "pending" | "failed";

const FAILED = new Set(["failed", "abandoned", "reversed"]);

// Turns a Paystack payment into an order. Called by the webhook and when the customer comes back
// from Paystack's page; both only pass the reference, and Paystack is asked for the rest. Safe to
// run twice: a checkout that already became an order is skipped.
export async function settlePaystackPayment(reference: string, expected_session_id?: string): Promise<PaystackOutcome> {
  let transaction: PaystackTransaction | null;
  try {
    transaction = await verifyPaystackPayment(reference);
  } catch (error) {
    // Paystack doesn't know this reference: nothing was paid with it.
    if (error instanceof PaystackError && (error.status === 400 || error.status === 404)) return "failed";
    throw error;
  }
  if (!transaction) return "pending";
  const session_id =
    typeof transaction.metadata.checkout_session === "string" ? transaction.metadata.checkout_session : "";
  // A reference from another checkout can't complete this one.
  if (!session_id || (expected_session_id && session_id !== expected_session_id)) return "failed";
  if (transaction.status !== "success") return FAILED.has(transaction.status) ? "failed" : "pending";

  const checkout = getBackend().checkout;
  const session = await checkout.getSession(session_id);
  if (!session) return "failed";
  if (session.status === "completed") return "paid";
  if (session.status !== "open") return "failed";

  const settings = await getSiteSettings();
  const to_pay = session.total - session.gift_card_amount;
  const currency = session.currency || settings.CURRENCY;
  // Never accept a payment for a different amount than the checkout's total.
  if (transaction.amount !== to_pay || transaction.currency.toUpperCase() !== currency.toUpperCase()) {
    await reportError(
      "paystack",
      "amount mismatch",
      new Error(`${transaction.amount} ${transaction.currency} != ${to_pay} ${currency} (${session_id})`),
    );
    return "failed";
  }

  try {
    const placed = await placeSessionOrder(session, settings, { status: "paid", provider_ref: transaction.reference });
    if (placed) await sendOrderEmails("order_confirmation", placed.order_number);
    return "paid";
  } catch (error) {
    if (error instanceof BackendError && (error.code === "out_of_stock" || error.code === "gift_card_unavailable")) {
      // Paid, but the last units sold in the meantime: give the money back right away.
      await refundUnplacedPayment(transaction.reference, transaction.amount, session_id);
      return "failed";
    }
    // The webhook and the customer's return can arrive together: the other one placed the order.
    const latest = await checkout.getSession(session_id);
    if (latest?.status === "completed") return "paid";
    await reportError("paystack", "place paid order", error);
    return "pending";
  }
}

async function refundUnplacedPayment(reference: string, amount: number, session_id: string): Promise<void> {
  try {
    await refundPaystackPayment(reference, amount);
    await getBackend().checkout.updateSession(session_id, { status: "failed" });
    await reportError("paystack", "out of stock after payment: refunded", new Error(session_id));
  } catch (error) {
    await reportError("paystack", "refund after out of stock", error);
  }
}
