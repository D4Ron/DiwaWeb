"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Motion system — Direction A.
 *
 *   entrance  1.25s, 18px travel, expo-out landing, staggered 140ms
 *   response  250-450ms  — hover, focus
 *   ambient   11-34s     — wave separators, hero drift
 *
 * Scroll reveals are CSS transitions gated on `html.js`, not a JS library
 * setting inline styles. That gate is the important part: without
 * JavaScript the `.reveal` rule never applies, so every section renders at
 * full opacity. Nothing is ever left invisible because a script failed —
 * which is the flaw in the reference site this design was measured against.
 */

/** Adds `.in` once the element has scrolled into view. Fires once. */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // If the gate never applied (no JS is impossible here, but reduced
    // motion collapses the transition anyway) this is simply a no-op.
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -80px 0px", threshold: 0.05 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return ref;
}

export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  /** Seconds, to match the previous API. */
  delay?: number;
  className?: string;
}) {
  const ref = useReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={`reveal ${className}`}
      style={delay ? { transitionDelay: `${delay}s` } : undefined}
    >
      {children}
    </div>
  );
}

/**
 * Staggers direct children. Each child's delay comes from its index, so the
 * markup stays declarative and there is no orchestration state to hold.
 */
export function Stagger({
  children,
  className = "",
  step = 0.14,
}: {
  children: ReactNode;
  className?: string;
  step?: number;
}) {
  const ref = useReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={`stagger ${className}`}
      style={{ ["--stagger-step" as string]: `${step}s` }}
    >
      {children}
    </div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`stagger-item ${className}`}>{children}</div>;
}

/**
 * Counts a production figure up when it enters view. The final value is
 * rendered on the server, so the number is correct in the HTML source and
 * for anyone who never runs the animation.
 */
export function CountUp({
  target,
  suffix = "",
  locale,
  duration = 2200,
}: {
  target: number;
  suffix?: string;
  locale: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(target);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let start: number | null = null;

    const run = () => {
      const tick = (ts: number) => {
        if (start === null) start = ts;
        const p = Math.min((ts - start) / duration, 1);
        // Matches the expo-out curve the entrances use.
        const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        setValue(Math.round(target * eased));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          // No setValue(0) here: the first animation frame produces the zero.
          // If frames never arrive (a throttled background tab), the figure
          // simply stays at its real value instead of being stuck on "0".
          run();
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );

    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {new Intl.NumberFormat(locale).format(value)}
      {suffix}
    </span>
  );
}


const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Thin bar along the top edge showing how far down the page you are.
 * Writes a single CSS variable per frame; the bar itself is pure CSS.
 */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      el.style.setProperty("--progress", String(max > 0 ? window.scrollY / max : 0));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={ref} aria-hidden className="scroll-progress" />;
}

/**
 * Moves its content a fraction of the scroll distance, so a background
 * drifts slower than the page. Only works while on screen, and does
 * nothing at all under reduced motion.
 */
export function Parallax({
  children,
  speed = 0.12,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;

    let frame = 0;
    let visible = true;

    const update = () => {
      frame = 0;
      if (!visible) return;
      const rect = el.parentElement?.getBoundingClientRect() ?? el.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) onScroll();
    });
    io.observe(el);

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}

/**
 * The production chain as a line that draws itself across the band, with
 * each step lighting up as the line reaches it. Two flows — new cylinders
 * and requalification — on a tab switch that replays the drawing.
 *
 * Server-rendered with the first flow visible, so the steps are in the HTML
 * whether or not this hydrates.
 */
export function ProcessLine({
  flows,
}: {
  flows: { id: string; label: string; steps: string[]; icons?: ReactNode[] }[];
}) {
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Switching flows has to *snap* back to the start, not animate back to
  // it: the new list mounts disarmed, with transitions switched off, and is
  // re-armed two frames later so the drawing plays forward from zero.
  const [armed, setArmed] = useState(true);
  const choose = (i: number) => {
    if (i === active) return;
    setArmed(false);
    setActive(i);
  };
  useEffect(() => {
    if (armed) return;
    // Force the reset styles to be computed, then re-arm. Deliberately not
    // requestAnimationFrame: rAF is throttled in background tabs and some
    // webviews, and if it never fired the steps would stay dimmed for good.
    void ref.current?.offsetWidth;
    const id = setTimeout(() => setArmed(true), 30);
    return () => clearTimeout(id);
  }, [armed]);

  const flow = flows[active];

  return (
    <div ref={ref}>
      <div
        role="tablist"
        aria-label={flows.map((f) => f.label).join(" / ")}
        className="mb-12 inline-flex rounded-full border border-white/15 bg-white/5 p-1"
      >
        {flows.map((f, i) => (
          <button
            key={f.id}
            role="tab"
            type="button"
            aria-selected={i === active}
            onClick={() => choose(i)}
            className={`rounded-full px-5 py-2 text-[13px] font-semibold transition-colors duration-300 ${
              i === active ? "bg-white text-navy" : "text-white/65 hover:text-white"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        className={`process relative ${inView && armed ? "in" : ""} ${armed ? "" : "process-reset"}`}
      >
        {/* the track: across on desktop, down on mobile */}
        <div
          aria-hidden
          className="absolute top-[11px] right-0 left-0 hidden h-px bg-white/12 lg:block"
        />
        <div
          aria-hidden
          className="process-track bg-indigo-light absolute top-[11px] right-0 left-0 hidden h-[2px] lg:block"
        />
        <div
          aria-hidden
          className="absolute top-0 bottom-0 left-[11px] w-px bg-white/12 lg:hidden"
        />
        <div
          aria-hidden
          className="process-track bg-indigo-light absolute top-0 bottom-0 left-[11px] w-[2px] lg:hidden"
        />

        <ol
          key={flow.id}
          className="relative grid gap-7 lg:grid-cols-8 lg:gap-4"
        >
          {flow.steps.map((step, i) => (
            <li
              key={step}
              className="flex items-start gap-5 lg:flex-col lg:gap-5"
              style={{ ["--i" as string]: i }}
            >
              <span
                aria-hidden
                className="process-dot bg-navy relative z-10 flex h-[24px] w-[24px] flex-none items-center justify-center rounded-full border border-white/25"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
              </span>
              <div className="process-label">
                {flow.icons?.[i]}
                <p className="text-indigo-light text-[11px] font-bold tracking-[0.14em] tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <p className="mt-1.5 text-[15px] leading-snug font-semibold text-white">
                  {step}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

