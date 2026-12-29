/**
 * Bon Plan API (central "Bon Plan" content of the OSEOR group), read on the server.
 *
 * One setting: BONPLAN_URL, the connection link generated in the Bon Plan admin
 * (Sites → the site → Connexion du site), e.g. https://api.example/v1/sites/diwa?key=pk_…
 * (BONPLAN_API_URL + BONPLAN_KEY + BONPLAN_SITE are still accepted.) When it is unset, or the API
 * cannot be reached, callers get null and keep their own local content. Reads are cached 60 s and
 * tagged (`bonplan:<site>`), so the API's webhook, received in src/app/api/bonplan/revalidate,
 * refreshes them at once.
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
export type BonPlanTextKey = "heroEyebrow" | "heroTitle" | "heroText" | "buttonLabel" | "sectionEyebrow" | "sectionTitle";
export type BonPlanPage = {
  showCounter: boolean;
  showZencardButton: boolean;
  showCards: boolean;
  columns: number;
  /** null = keep the site's own text. */
  texts: Record<BonPlanTextKey, string | null>;
};
export type BonPlanContent = { posters: BonPlanPoster[]; cards: BonPlanCard[]; page: BonPlanPage };

/** Layout used when the API is off: everything shown, the site's own texts. */
export const DEFAULT_PAGE: BonPlanPage = {
  showCounter: true,
  showZencardButton: true,
  showCards: true,
  columns: 4,
  texts: {
    heroEyebrow: null,
    heroTitle: null,
    heroText: null,
    buttonLabel: null,
    sectionEyebrow: null,
    sectionTitle: null,
  },
};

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

function connection() {
  const link = process.env.BONPLAN_URL ?? "";
  if (link) {
    try {
      const u = new URL(link);
      const m = u.pathname.match(/^(.*)\/v1\/sites\/([^/]+)\/?$/);
      if (m) return { base: u.origin + m[1], site: decodeURIComponent(m[2]!), key: u.searchParams.get("key") ?? "" };
    } catch {
      // fall through to the separate variables
    }
  }
  return {
    base: (process.env.BONPLAN_API_URL ?? "").replace(/\/+$/, ""),
    site: process.env.BONPLAN_SITE || "diwa",
    key: process.env.BONPLAN_KEY ?? "",
  };
}

async function get<T>(path: string, tag: string): Promise<T> {
  const c = connection();
  const res = await fetch(`${c.base}/v1/sites/${c.site}${path}`, {
    headers: { "X-BonPlan-Key": c.key },
    next: { revalidate: 60, tags: [`bonplan:${c.site}`, `bonplan:${c.site}:${tag}`] },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Bon Plan API: HTTP ${res.status}`);
  return (await res.json()) as T;
}

const configured = () => {
  const c = connection();
  return Boolean(c.base && c.key);
};

/** Posters, text cards and the page layout set in the admin; null when the API is off or down. */
export async function getBonPlan(locale: string): Promise<BonPlanContent | null> {
  if (!configured()) return null;
  try {
    const items: ApiPromotion[] = [];
    let cursor: string | null = null;
    let page = DEFAULT_PAGE;
    do {
      const q = new URLSearchParams({ locale, limit: "50" });
      if (cursor) q.set("cursor", cursor);
      const data = await get<{ items: ApiPromotion[]; nextCursor: string | null; page?: BonPlanPage }>(
        `/promotions?${q}`,
        "promotions",
      );
      items.push(...data.items);
      cursor = data.nextCursor;
      if (data.page) page = data.page;
    } while (cursor);
    return {
      page,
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

/* ---------- News (Actualités) ---------- */

export type BonPlanArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  bodyMd: string | null;
  bodyHtml: string | null;
  /** The body as plain paragraphs, for pages that print text rather than HTML. */
  bodyText: string;
  coverUrl: string | null;
  author: string | null;
  publishedAt: string;
};

type Summary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  author: string | null;
  cover: { url: string } | null;
  publishAt: string;
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };

/** Sanitised HTML from the API to plain text: paragraphs and line breaks kept, tags dropped. */
function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h[1-6]|blockquote)>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENTITIES[e] ?? "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Visible news, newest first, with their full text; null when the API is off or down, or when the
 * site's Articles module is off in the admin (the API answers 404): the page then reads its own
 * database. Switch the module on once the site's news is imported.
 */
export async function getBonPlanArticles(locale = "fr", limit?: number): Promise<BonPlanArticle[] | null> {
  if (!configured()) return null;
  try {
    const summaries: Summary[] = [];
    let cursor: string | null = null;
    do {
      const q = new URLSearchParams({ locale, limit: "50" });
      if (cursor) q.set("cursor", cursor);
      const page = await get<{ items: Summary[]; nextCursor: string | null }>(`/articles?${q}`, "articles");
      summaries.push(...page.items);
      cursor = limit && summaries.length >= limit ? null : page.nextCursor;
    } while (cursor);
    const shown = (limit ? summaries.slice(0, limit) : summaries).sort((a, b) =>
      b.publishAt.localeCompare(a.publishAt),
    );
    // The list carries no body: read each article (cached like the list).
    return await Promise.all(
      shown.map(async (s) => {
        const full = await get<{ bodyMd: string | null; bodyHtml: string | null }>(
          `/articles/${encodeURIComponent(s.slug)}?locale=${locale}`,
          "articles",
        );
        return {
          id: s.id,
          slug: s.slug,
          title: s.title,
          excerpt: s.excerpt,
          bodyMd: full.bodyMd,
          bodyHtml: full.bodyHtml,
          bodyText: full.bodyHtml ? htmlToText(full.bodyHtml) : (s.excerpt ?? ""),
          coverUrl: s.cover?.url ?? null,
          author: s.author,
          publishedAt: s.publishAt,
        };
      }),
    );
  } catch (e) {
    console.warn("[bon plan] news not read from the API, reading local news:", (e as Error).message);
    return null;
  }
}
