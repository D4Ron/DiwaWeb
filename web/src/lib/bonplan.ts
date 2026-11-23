/**
 * Bon Plan API (central "Bons Plans & ZenCard" content of the OSEOR group), read on the server.
 *
 * Switched on by BONPLAN_API_URL and BONPLAN_KEY (a publishable key, pk_…, created in the Bon Plan
 * admin for this site). When they are unset, or the API cannot be reached, callers get null and the
 * page keeps its own local content. Reads are cached 60 s and tagged, so the API's revalidation
 * webhook can refresh them at once (tags `bonplan:diwa`, `bonplan:diwa:promotions`).
 */
export type BonPlanPoster = { id: string; title: string; image: string; badge: string | null; url: string | null };
export type BonPlanCard = {
  id: string;
  title: string;
  text: string | null;
  image: string | null;
  badge: string | null;
  url: string | null;
  linkLabel: string | null;
};
export type BonPlanContent = { posters: BonPlanPoster[]; cards: BonPlanCard[] };

type ApiPromotion = {
  id: string;
  kind: "poster" | "card";
  title: string;
  excerpt: string | null;
  badge: string | null;
  ctaUrl: string | null;
  ctaLabel: string | null;
  image: { url: string } | null;
};

const SITE = process.env.BONPLAN_SITE || "diwa";

export async function getBonPlan(locale: string): Promise<BonPlanContent | null> {
  const base = (process.env.BONPLAN_API_URL ?? "").replace(/\/+$/, "");
  const key = process.env.BONPLAN_KEY ?? "";
  if (!base || !key) return null;
  try {
    const items: ApiPromotion[] = [];
    let cursor: string | null = null;
    do {
      const q = new URLSearchParams({ locale, limit: "50" });
      if (cursor) q.set("cursor", cursor);
      const res = await fetch(`${base}/v1/sites/${SITE}/promotions?${q}`, {
        headers: { "X-BonPlan-Key": key },
        next: { revalidate: 60, tags: [`bonplan:${SITE}`, `bonplan:${SITE}:promotions`] },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`Bon Plan API: HTTP ${res.status}`);
      const page = (await res.json()) as { items: ApiPromotion[]; nextCursor: string | null };
      items.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return {
      posters: items
        .filter((p) => p.kind === "poster" && p.image)
        .map((p) => ({ id: p.id, title: p.title, image: p.image!.url, badge: p.badge, url: p.ctaUrl })),
      cards: items
        .filter((p) => p.kind === "card")
        .map((p) => ({
          id: p.id,
          title: p.title,
          text: p.excerpt,
          image: p.image ? p.image.url : null,
          badge: p.badge,
          url: p.ctaUrl,
          linkLabel: p.ctaLabel,
        })),
    };
  } catch (e) {
    console.warn("[bon plan] API unavailable, showing local content:", (e as Error).message);
    return null;
  }
}
