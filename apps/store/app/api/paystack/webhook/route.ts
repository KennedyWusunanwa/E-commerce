import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { settlePaystackPayment } from "@repo/core/lib/paystack/paystack-orders";
import { isPaystackSignatureValid } from "@repo/core/lib/paystack/paystack-server";

const event_schema = z.object({ event: z.string(), data: z.object({ reference: z.string().min(1) }) });

// Paystack → us (Settings → Payments shows this address to paste in Paystack's dashboard). The
// signature is checked before anything else; the payment itself is then re-read from Paystack.
export async function POST(request: NextRequest) {
  const body = await request.text();
  if (!(await isPaystackSignatureValid(body, request.headers.get("x-paystack-signature")))) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const event = event_schema.safeParse(json);
  if (event.success && event.data.event === "charge.success") {
    try {
      // "pending" = a temporary problem on our side: a 500 makes Paystack send the event again.
      if ((await settlePaystackPayment(event.data.data.reference)) === "pending") {
        return NextResponse.json({ error: "generic" }, { status: 500 });
      }
    } catch {
      return NextResponse.json({ error: "generic" }, { status: 500 });
    }
  }
  return NextResponse.json({ received: true });
}
