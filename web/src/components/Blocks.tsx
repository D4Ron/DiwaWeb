import { Img as Image } from "@/components/Img";
import type { CSSProperties, ReactNode } from "react";
import { PageArt, type ArtName } from "./Drawings";
import { Reveal } from "./Motion";
import { Scene3D } from "./three/Scene3D";

/**
 * Splits a headline into words that each rise out of their own mask.
 * Pure CSS, server-rendered: the words are real text in the HTML, and the
 * animation runs with or without JavaScript. `base` is the delay before the
 * first word, in seconds; the loader's intro offset is added on top.
 */
export function SplitWords({ text, base = 0.2 }: { text: string; base?: number }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span
            className="split-word"
            style={{ ["--i" as string]: i, ["--base" as string]: `${base}s` } as CSSProperties}
          >
            <span>{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/** Style helper for pieces that should wait for the loader on first visit. */
export const introDelay = (ms: number) =>
  ({ ["--delay" as string]: `${ms}ms` }) as CSSProperties;

/** Page shell — one max width for the whole site. */
export function Container({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1180px] px-6 sm:px-10 ${className}`}>
      {children}
    </div>
  );
}

/** The uppercase label that sits above section headings. */
export function Kicker({
  children,
  tone = "indigo",
}: {
  children: ReactNode;
  tone?: "indigo" | "white" | "green";
}) {
  const colour =
    tone === "white"
      ? "text-white/65"
      : tone === "green"
        ? "text-works-green"
        : "text-indigo";

  return (
    <p
      className={`kicker mb-3 text-[11px] font-semibold tracking-[0.17em] uppercase ${colour}`}
    >
      {children}
    </p>
  );
}

/** Section heading with the growing indigo rule beneath it. */
export function SectionHead({
  kicker,
  title,
  lead,
  tone = "indigo",
  align = "left",
}: {
  kicker?: string;
  title: string;
  lead?: string;
  tone?: "indigo" | "white" | "green";
  align?: "left" | "center";
}) {
  const centred = align === "center";

  return (
    <Reveal className={`section-head ${centred ? "text-center" : ""}`}>
      {kicker ? <Kicker tone={tone}>{kicker}</Kicker> : null}
      <h2 className={`mask-heading ${tone === "white" ? "text-white" : ""}`}>
        <span>{title}</span>
      </h2>
      <div
        className={`animate-rule mt-6 h-[3px] w-14 rounded-full ${
          tone === "white" ? "bg-white/70" : "bg-indigo"
        } ${centred ? "mx-auto" : ""}`}
      />
      {lead ? (
        <p
          className={`mt-6 max-w-[68ch] text-lg leading-relaxed ${
            centred ? "mx-auto" : ""
          } ${tone === "white" ? "text-white/80" : "text-muted"}`}
        >
          {lead}
        </p>
      ) : null}
    </Reveal>
  );
}

/** Inner-page hero: photo in a frame with a line drawing (for products, the 3D models). */
export function PageHero({
  eyebrow,
  title,
  lead,
  image,
  art,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  image: string;
  /** Line drawing on the glass card; left out, the photo stands alone. */
  art?: ArtName;
}) {
  return (
    <header className="az-sky relative overflow-hidden">
      <Container className="relative z-10 grid items-center gap-12 pt-36 pb-16 sm:pt-44 sm:pb-24 md:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="az-tag animate-rise-sm intro-delay" style={introDelay(100)}>
            {eyebrow}
          </p>
          <h1 className="mt-6 max-w-[17ch] text-[clamp(34px,4.8vw,62px)]">
            <SplitWords text={title} base={0.2} />
          </h1>
          {lead ? (
            <p
              className="animate-rise intro-delay text-muted mt-7 max-w-[54ch] text-lg leading-relaxed"
              style={introDelay(560)}
            >
              {lead}
            </p>
          ) : null}
        </div>
        {art === "products" ? (
          <Scene3D name="hero" className="h-[380px] md:h-[520px]">
            <PageArt name="products" />
          </Scene3D>
        ) : (
          <Reveal className="relative pb-10 pl-6 sm:pl-10">
            <div className="wipe relative aspect-[5/4] overflow-hidden rounded-3xl">
              <Image src={image} alt="" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </div>
            {art ? (
              <div className="az-glass absolute bottom-0 left-0 w-[56%] rounded-2xl p-4">
                <PageArt name={art} />
              </div>
            ) : null}
          </Reveal>
        )}
      </Container>
    </header>
  );
}

/** Image card used for products and news. */
export function MediaCard({
  image,
  title,
  body,
  meta,
  cta,
  href,
}: {
  image: string;
  title: string;
  body: string;
  meta?: string;
  cta?: string;
  href?: string;
}) {
  const inner = (
    <>
      <div className="wipe aspect-[4/3] overflow-hidden">
        <Image
          src={image}
          alt=""
          width={900}
          height={675}
          className="h-full w-full object-cover transition-transform duration-[1100ms] ease-[var(--ease-soft)] group-hover:scale-107"
        />
      </div>
      <div className="flex flex-1 flex-col p-7">
        {meta ? (
          <p className="text-muted mb-2 text-[11px] tracking-[0.12em] uppercase">
            {meta}
          </p>
        ) : null}
        <h3>{title}</h3>
        <p className="text-muted mt-3 flex-1 text-[15px] leading-relaxed">
          {body}
        </p>
        {cta ? (
          <span className="text-indigo mt-5 text-sm font-semibold">
            {cta} <span className="btn-arrow">→</span>
          </span>
        ) : null}
      </div>
    </>
  );

  const shell =
    "group border-rule bg-paper flex h-full flex-col overflow-hidden rounded-2xl border transition-[transform,box-shadow] duration-[550ms] ease-[var(--ease-soft)] hover:-translate-y-1.5 hover:shadow-[0_26px_50px_-26px_rgba(26,26,61,0.42)]";

  return href ? (
    <a href={href} className={shell}>
      {inner}
    </a>
  ) : (
    <article className={shell}>{inner}</article>
  );
}

/** Primary / ghost buttons. The arrow slides on hover. */
export function Button({
  children,
  href,
  variant = "primary",
  className = "",
  style,
}: {
  children: ReactNode;
  href: string;
  variant?: "primary" | "ghost" | "white";
  className?: string;
  style?: CSSProperties;
}) {
  const styles = {
    primary:
      "bg-indigo text-white hover:bg-indigo-deep hover:shadow-[0_14px_30px_-12px_rgba(93,91,157,0.7)]",
    ghost: "border border-white/30 text-white hover:bg-white/10",
    white:
      "bg-white text-indigo hover:shadow-[0_16px_34px_-14px_rgba(0,0,0,0.45)]",
  }[variant];

  return (
    <a
      href={href}
      style={style}
      className={`inline-flex items-center gap-2.5 rounded-lg px-7 py-3.5 text-[15px] font-semibold transition-all duration-[450ms] ease-[var(--ease-soft)] hover:-translate-y-0.5 ${styles} ${className}`}
    >
      {children}
      <span aria-hidden className="btn-arrow">
        →
      </span>
    </a>
  );
}

/** Tick list used for certifications, benefits and guarantees. */
export function TickList({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[15px] leading-snug">
          <span aria-hidden className="text-works-green flex-none">
            ✓
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}
