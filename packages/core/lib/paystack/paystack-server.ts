import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

import { getSecret } from "@repo/core/lib/secrets";

// Paystack (cards and Mobile Money), through its REST API with the secret key from
// Settings → Payments (encrypted) or the PAYSTACK_SECRET_KEY env. No SDK: four calls with fetch.
// Amounts are in the currency's smallest unit (pesewas for GHS), like ours.

// PAYSTACK_API_URL points at a stand-in server for local tests; it is ignored in production.
const API = (process.env.NODE_ENV !== "production" && process.env.PAYSTACK_API_URL) || "https://api.paystack.co";
const TIMEOUT_MS = 15_000;

export async function isPaystackReady(): Promise<boolean> {
  return Boolean(await getSecret("PAYSTACK_SECRET_KEY"));
}

// `status` is Paystack's HTTP status (0 when no answer came back).
export class PaystackError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

// A quick read proves a secret key works before it's saved (Settings → Payments).
export async function isPaystackKeyValid(secret: string): Promise<boolean> {
  return call("/transaction?perPage=1", secret)
    .then(() => true)
    .catch(() => false);
}

async function call(path: string, secret: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`${API}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  const json: unknown = await response.json().catch(() => null);
  const envelope = z.object({ status: z.boolean(), message: z.string().optional(), data: z.unknown() }).safeParse(json);
  if (!response.ok || !envelope.success || !envelope.data.status) {
    const message = envelope.success ? envelope.data.message : undefined;
    throw new PaystackError(
      `paystack ${path.split("/").slice(0, 3).join("/")}: HTTP ${response.status} ${message ?? ""}`,
      response.status,
    );
  }
  return envelope.data.data;
}

const initialized_schema = z.object({ authorization_url: z.url(), reference: z.string().min(1) });

export type PaystackStart = {
  email: string;
  amount: number;
  currency: string;
  // Unique per payment attempt.
  reference: string;
  // Where Paystack sends the customer afterwards (it adds ?reference=…).
  callback_url: string;
  metadata: Record<string, string>;
};

// Opens a payment and returns the address of Paystack's payment page. null = no key set.
export async function startPaystackPayment(input: PaystackStart): Promise<string | null> {
  const secret = await getSecret("PAYSTACK_SECRET_KEY");
  if (!secret) return null;
  const data = initialized_schema.parse(await call("/transaction/initialize", secret, input));
  return data.authorization_url;
}

const transaction_schema = z.object({
  // "success", "failed", "abandoned", "ongoing", "pending"…
  status: z.string(),
  reference: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  metadata: z
    .preprocess(
      (value) => (typeof value === "object" && value !== null ? value : {}),
      z.record(z.string(), z.unknown()),
    )
    .catch({}),
});
export type PaystackTransaction = z.infer<typeof transaction_schema>;

// What Paystack itself says about a payment. Always asked from the server with the secret key:
// neither the browser's return nor a webhook body is trusted for the amount or the status.
export async function verifyPaystackPayment(reference: string): Promise<PaystackTransaction | null> {
  const secret = await getSecret("PAYSTACK_SECRET_KEY");
  if (!secret) return null;
  return transaction_schema.parse(await call(`/transaction/verify/${encodeURIComponent(reference)}`, secret));
}

export async function refundPaystackPayment(reference: string, amount: number): Promise<boolean> {
  const secret = await getSecret("PAYSTACK_SECRET_KEY");
  if (!secret || !reference) return false;
  await call("/refund", secret, { transaction: reference, amount });
  return true;
}

// Paystack signs each webhook body with HMAC-SHA512 under the secret key (x-paystack-signature).
export async function isPaystackSignatureValid(body: string, signature: string | null): Promise<boolean> {
  const secret = await getSecret("PAYSTACK_SECRET_KEY");
  if (!secret || !signature) return false;
  const expected = Buffer.from(createHmac("sha512", secret).update(body).digest("hex"));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
