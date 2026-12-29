import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BonsPlans } from "@/components/BonsPlans";
import { getBonPlan } from "@/lib/bonplan";
import "./bons-plans.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "bonsPlans" });

  return {
    title: `${t("title")} — Diwa Industries`,
    description: t("sub"),
  };
}

/**
 * Re-rendered at most once a minute. This also matters when BONPLAN_URL is
 * only set on the running server (Docker): the page is built without it, and
 * would otherwise keep the local posters until the next build.
 */
export const revalidate = 60;

/** Posters, text cards and layout come from the group's Bon Plan admin. */
export default async function BonsPlansPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Central Bon Plan content (null: API off or down, the component shows its local posters).
  const content = await getBonPlan(locale);

  const contactHref =
    locale === "fr" ? "/contact" : locale === "pt" ? "/pt/contacto" : "/en/contact";

  return (
    <BonsPlans contactHref={contactHref} content={content} />
  );
}
