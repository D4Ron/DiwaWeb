import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Stagger, StaggerItem } from "@/components/Motion";
import { Container, MediaCard, PageHero } from "@/components/Blocks";
import { articles } from "@/content/news";

export default async function NewsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("news");
  const loc = locale as Locale;

  return (
    <>
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("pageTitle")}
        lead={t("pageLead")}
        image="/images/facility/warehouse-cylinders.jpg"
        art="news"
      />

      <section className="py-24 sm:py-28">
        <Container>
          <Stagger className="grid gap-6 md:grid-cols-3">
            {articles.map((article) => (
              <StaggerItem key={article.id} className="h-full">
                <MediaCard
                  image={article.image}
                  title={article.title[loc]}
                  body={article.excerpt[loc]}
                  meta={new Date(article.date).toLocaleDateString(locale, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                  cta={t("readMore")}
                  href={getPathname({
                    locale: loc,
                    href: { pathname: "/news/[slug]", params: { slug: article.slug[loc] } },
                  })}
                />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>
    </>
  );
}
