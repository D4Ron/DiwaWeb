import { Img as Image } from "@/components/Img";
import { Button, Container, MediaCard, SectionHead, SplitWords, TickList, introDelay } from "@/components/Blocks";
import { CountUp, Parallax, ProcessLine, Reveal, Stagger, StaggerItem } from "@/components/Motion";
import { Scene3D } from "@/components/three/Scene3D";
import { WaveBand } from "@/components/Wave";
import { Blueprint, LINE_ICONS, LineIcon, LoopDrawing, STEP_ICONS } from "./Drawings";
import { homeData } from "./home-data";

const PARTS = ["valve", "collar", "upper", "weld", "foot"] as const;

/** Homepage, built around the cylinder in 3D. */
export async function Home({ locale }: { locale: string }) {
  const { t, to, lines, figures, steps, credentials, news, partners } = await homeData(locale);
  const fmt = new Intl.NumberFormat(locale);
  const sizes = [
    [3, t("home.range.u3")], [6, t("home.range.u6")], [12.5, t("home.range.u12")], [25, t("home.range.u25")], [50, t("home.range.u50")],
  ] as const;
  const icons = (flow: "production" | "requalification") =>
    STEP_ICONS[flow].map((name) => <LineIcon key={name} name={name} className="mb-4 h-10 w-10" />);

  return (
    <>
      {/* ------------------------------ Hero ------------------------------ */}
      <header className="az-sky relative overflow-hidden">
        <Container className="relative z-10 grid items-center gap-6 pt-32 lg:min-h-[86vh] lg:grid-cols-[1fr_1fr] lg:pt-24">
          <div className="lg:pb-10">
            <p className="az-tag animate-rise-sm intro-delay" style={introDelay(100)}>
              {t("hero.eyebrow")}
            </p>
            <h1 className="mt-7 max-w-[12ch]">
              <SplitWords text={t("hero.title")} />
            </h1>
            <p
              className="animate-rise intro-delay text-ink-2 mt-7 max-w-[48ch] text-[clamp(16px,1.5vw,18px)] leading-relaxed"
              style={introDelay(560)}
            >
              {t("hero.subtitle")}
            </p>
            <div className="animate-rise intro-delay mt-9 flex flex-wrap gap-3" style={introDelay(740)}>
              <Button href={to("/contact")}>{t("hero.cta")}</Button>
              <a href={to("/products-services")} className="az-btn-quiet">
                {t("hero.ctaSecondary")}
              </a>
            </div>
          </div>

          <div className="relative">
            <Scene3D name="hero" className="h-[440px] sm:h-[520px] lg:h-[76vh]">
              <Blueprint />
            </Scene3D>
            <p className="az-drag">{t("home.drag")}</p>
          </div>
        </Container>

        <Container className="relative z-10 pb-12">
          <ul className="az-glass grid overflow-hidden rounded-3xl sm:grid-cols-2 lg:grid-cols-4">
            {lines.map((line, i) => (
              <li key={line.key} className="az-line animate-fade intro-delay" style={introDelay(900 + i * 90)}>
                <a href={line.href} className="group flex h-full items-center gap-4 p-6">
                  <LineIcon name={LINE_ICONS[line.key]} className="line-now h-11 w-11 flex-none" />
                  <span>
                    <span className="text-ink block font-bold">{line.title}</span>
                    <span className="text-muted mt-0.5 block text-[13.5px] leading-snug">{line.body}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </header>

      {/* ------------------------- Intro, figures ------------------------- */}
      <section className="py-24 sm:py-32">
        <Container>
          <Reveal className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <h2>{t("intro.title")}</h2>
            <p className="text-muted leading-[1.75]">{t("intro.body")}</p>
          </Reveal>
          <Stagger className="az-figures mt-16 grid grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
            {figures.map((f) => (
              <StaggerItem key={f.l} className="az-figure">
                <div className="text-indigo text-[clamp(30px,4.4vw,58px)] leading-none font-semibold tracking-[-0.04em]">
                  <CountUp target={f.n} suffix={f.s} locale={locale} />
                </div>
                <p className="text-muted mt-3 text-[14.5px]">{f.l}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* -------------- Exploded view, driven by the scroll --------------- */}
      <section data-anatomy data-step="0" className="az-anatomy relative">
        <div className="az-anatomy-pin">
          <Container className="grid h-full content-center gap-4 pt-20 lg:pt-0 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-10">
            <div className="relative z-10">
              <p className="az-tag">{t("home.anatomy.kicker")}</p>
              <h2 className="mt-5 max-w-[14ch]">{t("home.anatomy.title")}</h2>
              <ol className="az-steps mt-6 lg:mt-10">
                {PARTS.map((part, i) => (
                  <li key={part} data-i={i}>
                    <h3>{t(`home.anatomy.${part}.title`)}</h3>
                    <p>{t(`home.anatomy.${part}.body`)}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="relative h-[50svh] lg:h-[88vh]">
              <Scene3D name="anatomy" className="h-full">
                <Blueprint />
              </Scene3D>
              <svg aria-hidden className="az-leaders">
                {PARTS.map((part, i) => (
                  <line key={part} data-leader data-i={i} />
                ))}
              </svg>
              {PARTS.map((part, i) => (
                <span key={part} aria-hidden data-part data-i={i} className="az-label">
                  {t(`home.anatomy.${part}.title`)}
                </span>
              ))}
            </div>
          </Container>
        </div>
      </section>

      {/* ----------------------------- Range ------------------------------ */}
      <section className="overflow-hidden py-24 sm:py-32">
        <Container>
          <SectionHead title={t("home.range.title")} lead={t("home.range.body")} />
          <div className="mt-10">
            <Scene3D name="range" className="h-[300px] sm:h-[460px]" />
            <ul className="border-indigo/25 grid grid-cols-5 border-t">
              {sizes.map(([kg, use]) => (
                <li key={kg} data-size className="az-size">
                  <span className="text-ink block text-[clamp(16px,2.2vw,26px)] font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums">
                    {fmt.format(kg)} kg
                  </span>
                  <span className="text-muted mt-1 block text-[11.5px] leading-tight sm:text-[14px]">{use}</span>
                </li>
              ))}
            </ul>
            <p className="text-muted mt-8 text-[13px]">{t("home.range.note")}</p>
          </div>
        </Container>
      </section>

      {/* ---------------------------- Process ----------------------------- */}
      <section className="az-night bg-blueprint relative overflow-hidden py-24 text-white sm:py-32">
        <Container className="relative">
          <SectionHead tone="white" title={t("home.process.title")} lead={t("home.process.lead")} />
          <div className="mt-12">
            <ProcessLine
              flows={(["production", "requalification"] as const).map((id) => ({
                id,
                label: t(`home.process.${id}`),
                steps: steps[id],
                icons: icons(id),
              }))}
            />
          </div>
        </Container>
      </section>

      {/* ------------------------- Sustainability ------------------------- */}
      <section className="bg-mint py-24 sm:py-32">
        <Container className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <LoopDrawing
              caption={t("home.loop")}
              stages={[0, 2, 4, 7].map((i) => steps.requalification[i])}
            />
          </Reveal>
          <Reveal delay={0.12}>
            <h2>{t("sustainability.title")}</h2>
            <p className="text-muted mt-6 max-w-[58ch] leading-relaxed">{t("sustainability.body")}</p>
            <Button href={to("/sustainability")} className="mt-9">
              {t("sustainability.cta")}
            </Button>
          </Reveal>
        </Container>
      </section>

      {/* ---------------- Certifications, beside the plant ---------------- */}
      <section className="py-24 sm:py-32">
        <Container className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <div className="wipe relative aspect-[4/5] overflow-hidden rounded-3xl">
              <Parallax speed={0.07} className="absolute inset-x-0 -top-[8%] -bottom-[8%]">
                <Image
                  src="/images/facility/production-line.jpg"
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </Parallax>
            </div>
          </Reveal>
          <div>
            <SectionHead title={t("certifications.title")} lead={t("certifications.body")} />
            <Stagger className="mt-10">
              {credentials.map((group) => (
                <StaggerItem key={group.heading} className="border-rule grid gap-x-8 border-t py-6 sm:grid-cols-[150px_1fr]">
                  <h3 className="text-[16px]">{group.heading}</h3>
                  <div className="[&>ul]:mt-3 sm:[&>ul]:mt-0">
                    <TickList items={group.items} />
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </Container>
      </section>

      {/* ------------------------------ News ------------------------------ */}
      <section className="bg-mint py-24 sm:py-32">
        <Container>
          <SectionHead title={t("news.pageTitle")} lead={t("news.pageLead")} />
          <Stagger className="mt-14 grid gap-6 md:grid-cols-3">
            {news.map(({ id, ...card }) => (
              <StaggerItem key={id} className="h-full">
                <MediaCard {...card} cta={t("news.readMore")} />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* ---------------------------- Partners ---------------------------- */}
      <section className="bg-mint pb-24">
        <Container>
          {/* not a Reveal: its opacity layer would break the multiply blend */}
          <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-8">
            <h2 className="text-[22px]">{t("partners.title")}</h2>
            {partners.map((p) => (
              <Image key={p.alt} src={p.src} alt={p.alt} width={200} height={90} className="h-11 w-auto mix-blend-multiply" />
            ))}
          </div>
        </Container>
      </section>

      {/* ----------------------------- Contact ---------------------------- */}
      <div className="bg-mint pb-16">
        <WaveBand>
          <Reveal>
            <h2 className="text-white">{t("about.ctaTitle")}</h2>
            <p className="mx-auto mt-6 max-w-[58ch] text-white/85">{t("about.ctaBody")}</p>
            <Button href={to("/contact")} variant="white" className="mt-9">
              {t("about.ctaButton")}
            </Button>
          </Reveal>
        </WaveBand>
      </div>
    </>
  );
}
