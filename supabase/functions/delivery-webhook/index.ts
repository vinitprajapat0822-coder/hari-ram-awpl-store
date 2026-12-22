declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Response | Promise<Response>): void;
};

const encoder = new TextEncoder();

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" },
  });
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function hmacSha256Hex(secret: string, body: string) {
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "content-type, x-delivery-signature",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const secret = Deno.env.get("DELIVERY_WEBHOOK_SECRET");
  if (!secret) return json({ error: "Webhook verification is not configured." }, 503);
  const supplied = request.headers.get("x-delivery-signature")?.trim().toLowerCase().replace(/^sha256=/, "");
  if (!supplied || !/^[a-f0-9]{64}$/.test(supplied)) {
    return json({ error: "A valid HMAC signature header is required." }, 401);
  }

  const rawBody = await request.text();
  const expected = await hmacSha256Hex(secret, rawBody);
  if (!constantTimeEqual(supplied, expected)) {
    return json({ error: "Webhook signature verification failed." }, 401);
  }

  let event: { event_id?: unknown; order_id?: unknown; status?: unknown; provider?: unknown };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid webhook JSON body." }, 400);
  }
  if (typeof event.event_id !== "string" || typeof event.order_id !== "string"
    || typeof event.status !== "string" || typeof event.provider !== "string") {
    return json({ error: "Webhook event fields are incomplete." }, 400);
  }

  // Signature verification is implemented. Provider-specific event/status mapping,
  // replay storage and an authorized order update are intentionally not enabled yet.
  return json({
    signature_verified: true,
    event_accepted: true,
    status_applied: false,
    reason: "provider_event_mapping_not_configured",
  }, 202);
});
