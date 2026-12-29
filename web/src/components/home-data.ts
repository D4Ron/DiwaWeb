import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { articles } from "@/content/news";

/** Homepage content: links, figures, news. */
export async function homeData(locale: string) {
  const t = await getTranslations();
  const loc = locale as Locale;

  const to = (
    href: "/contact" | "/products-services" | "/sustainability" | "/news" | "/about",
    hash?: string,
  ) => getPathname({ locale: loc, href }) + (hash ? `#${hash}` : "");

  return {
    t,
    to,
    lines: (["manufacturing", "requalification", "co2", "accessories"] as const).map((key) => ({
      key,
      title: t(`home.lines.${key}.title`),
      body: t(`home.lines.${key}.body`),
      href: to("/products-services", key),
      image: {
        manufacturing: "/images/facility/press-forming.jpg",
        requalification: "/images/facility/paint-booth.jpg",
        co2: "/images/facility/plant-exterior.jpg",
        accessories: "/images/products/cylinder-lineup.jpg",
      }[key],
    })),
    figures: [
      { n: 2000000, s: "+", l: t("stats.cylindersPerYear") },
      { n: 3600, s: "", l: t("stats.requalifiedPerDay") },
      { n: 180, s: "", l: t("about.figures.jobs") },
      { n: 3, s: "", l: t("stats.certifications") },
    ],
    steps: {
      production: t.raw("home.process.stepsProduction") as string[],
      requalification: t.raw("home.process.stepsRequalification") as string[],
    },
    credentials: [
      { heading: t("certifications.certHeading"), items: [t("credentials.iso9001"), t("credentials.iso45001"), t("credentials.iso14001")] },
      { heading: t("certifications.auditHeading"), items: [t("credentials.total"), t("credentials.oryx")] },
      { heading: t("certifications.membershipHeading"), items: [t("certifications.membership")] },
    ],
    news: articles.map((a) => ({
      id: a.id,
      image: a.image,
      title: a.title[loc],
      body: a.excerpt[loc],
      meta: new Date(a.date).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }),
      href: getPathname({ locale: loc, href: { pathname: "/news/[slug]", params: { slug: a.slug[loc] } } }),
    })),
    partners: [
      { src: "/images/partners/pegaz.png", alt: "Pegaz" },
      { src: "/images/partners/sodigaz.jpg", alt: "Sodigaz" },
      { src: "/images/partners/zener.png", alt: "Zener" },
      { src: "/images/partners/total.jpg", alt: "T-Oil" },
    ],
  };
}
