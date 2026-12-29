"use client";

import { useEffect, useRef, type ReactNode } from "react";

export type SceneHandle = { dispose: () => void } | null;
export type SceneModule = { mount: (host: HTMLElement) => Promise<SceneHandle> };

const SCENES = {
  hero: () => import("./scenes/hero"),
  anatomy: () => import("./scenes/anatomy"),
  range: () => import("./scenes/range"),
} satisfies Record<string, () => Promise<SceneModule>>;

/**
 * Mounts a 3D scene once it is near the viewport. three.js is only
 * downloaded at that point, so pages without a model never pay for it.
 * `children` is the fallback: it shows until the first frame is drawn, and
 * stays if WebGL is unavailable.
 */
export function Scene3D({
  name,
  className = "",
  children,
}: {
  name: keyof typeof SCENES;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let handle: SceneHandle = null;
    let gone = false;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        SCENES[name]()
          .then((m) => m.mount(host))
          .then((h) => {
            if (gone) h?.dispose();
            else {
              handle = h;
              host.dataset[h ? "live" : "failed"] = "";
            }
          })
          .catch((e) => {
            host.dataset.failed = "";
            console.warn("3D scene unavailable", e);
          });
      },
      { rootMargin: "500px" },
    );
    io.observe(host);

    return () => {
      gone = true;
      io.disconnect();
      handle?.dispose();
      delete host.dataset.live;
    };
  }, [name]);

  return (
    <div ref={ref} className={`scene3d ${className}`}>
      {children ? <div className="scene3d-fallback">{children}</div> : null}
    </div>
  );
}
