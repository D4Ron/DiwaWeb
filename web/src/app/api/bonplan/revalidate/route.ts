import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

/**
 * Called by the group's Bon Plan API whenever content is published, updated
 * or withdrawn, so the Bons Plans page follows at once instead of within a
 * minute. Contract: BonPlanAPI/docs/consuming.md, "Revalidation webhook".
 *
 * The secret is generated in the Bon Plan admin and set by whoever operates
 * the deployment. Without it this answers 503 and the page still refreshes
 * every 60 s.
 */
const TOLERANCE_S = 300;

function signed(secret: string, header: string | null, body: string) {
  const m = header?.match(/^t=(\d+),\s*v1=([0-9a-f]{64})$/);
  if (!m || Math.abs(Date.now() / 1000 - Number(m[1])) > TOLERANCE_S) return false;
  const expected = createHmac("sha256", secret).update(`${m[1]}.${body}`).digest();
  return timingSafeEqual(expected, Buffer.from(m[2]!, "hex"));
}

export async function POST(request: Request) {
  const secret = process.env.BONPLAN_WEBHOOK_SECRET;
  if (!secret) return new Response("webhook not configured", { status: 503 });

  const body = await request.text();
  if (!signed(secret, request.headers.get("bonplan-signature"), body)) {
    return new Response("invalid signature", { status: 401 });
  }

  let tags: unknown;
  try {
    tags = (JSON.parse(body) as { tags?: unknown } | null)?.tags;
  } catch {
    return new Response("invalid payload", { status: 400 });
  }
  if (!Array.isArray(tags)) return new Response("invalid payload", { status: 400 });

  for (const tag of tags) {
    // expire 0: withdrawn content must not be served one more time.
    if (typeof tag === "string" && tag.startsWith("bonplan:")) revalidateTag(tag, { expire: 0 });
  }
  return new Response(null, { status: 204 });
}
