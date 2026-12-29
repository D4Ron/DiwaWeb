import * as THREE from "three";

/**
 * Shared plumbing for every 3D scene: renderer, lighting, sizing, and a loop
 * that only runs while the canvas is on screen and the tab is visible.
 * Under reduced motion there is no loop, just a still frame redrawn on demand.
 */

export type Frame = { t: number; dt: number; pointer: THREE.Vector2 };

export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  still: boolean;
  /** Draw once, for scroll-driven scenes under reduced motion. */
  draw: () => void;
  dispose: () => void;
};

/** Soft-box studio in sky, white and lilac: gives the paint its reflections. */
function studio() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x8ea6dc);
  const box = (color: number, k: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(0xffffff, 8, 5, 5, [0, 6, 1]);
  box(0xffffff, 11, 1.1, 7, [-5, 1, 3]);
  box(0x8fd0ff, 4, 2.5, 7, [-5, 0, -3]);
  box(0xc4b2ff, 4, 2.5, 7, [5, 0, 1]);
  box(0xffffff, 3, 0.7, 6, [3.5, 1, 5]);
  box(0x7f95d6, 1, 14, 14, [0, -5, 0]);
  return s;
}

export function createStage(
  host: HTMLElement,
  camera: THREE.Camera,
  opts: {
    maxDpr?: number;
    onResize: (w: number, h: number) => void;
    onFrame: (f: Frame) => void;
  },
): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null; // the line drawing underneath stays visible
  }

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.maxDpr ?? 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.className = "stage-canvas";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio(), 0.03);
  scene.environment = env.texture;
  pmrem.dispose();

  const pointer = new THREE.Vector2();
  const goal = new THREE.Vector2();
  const onPointer = (e: PointerEvent) =>
    goal.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);

  let t = 0;
  let last = 0;
  // Halve the pixel count, once, if this device cannot keep up.
  let slow = 0;
  let counted = 0;
  const step = (now: number) => {
    // Gaps over 250 ms are a throttled tab, not a slow GPU.
    if (last && now - last < 250 && renderer.getPixelRatio() > 1) {
      counted++;
      if (now - last > 34) slow++;
      if (counted === 90) {
        if (slow > 60) {
          renderer.setPixelRatio(1);
          size();
        }
        counted = slow = 0;
      }
    }
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    t += dt;
    pointer.lerp(goal, 1 - Math.exp(-dt * 4));
    opts.onFrame({ t, dt, pointer });
    renderer.render(scene, camera);
    renderer.domElement.classList.add("ready");
  };
  const draw = () => {
    // Far enough in that every entrance has finished.
    opts.onFrame({ t: 60, dt: 0, pointer });
    renderer.render(scene, camera);
    renderer.domElement.classList.add("ready");
  };

  // Shaders are built off the main thread on first show: on a cold GPU cache
  // that takes seconds, and the page must stay scrollable meanwhile.
  let onScreen = false;
  let compiled: "no" | "busy" | "yes" = "no";
  let disposed = false;
  const sync = () => {
    if (disposed) return;
    const run = onScreen && !document.hidden && !still;
    if (run && compiled !== "yes") {
      if (compiled === "no") {
        compiled = "busy";
        const done = () => {
          compiled = "yes";
          sync();
        };
        renderer.compileAsync(scene, camera).then(done, done);
      }
      return;
    }
    last = 0;
    renderer.setAnimationLoop(run ? step : null);
  };

  const size = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    opts.onResize(w, h);
    if (still) draw();
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  size();

  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    sync();
  }, { rootMargin: "80px" });
  io.observe(host);
  document.addEventListener("visibilitychange", sync);
  if (!still) window.addEventListener("pointermove", onPointer, { passive: true });

  return {
    renderer,
    scene,
    still,
    draw,
    dispose() {
      disposed = true;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onPointer);
      renderer.setAnimationLoop(null);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const mat of [m.material].flat()) mat?.dispose();
      });
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/** Soft contact shadow under a model. */
export function contactShadow(radius: number, color = "18,30,90", strength = 0.45) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${color},${strength})`);
  grad.addColorStop(0.55, `rgba(${color},${strength * 0.35})`);
  grad.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.001;
  return m;
}

export function loadLogo(src: string) {
  return new THREE.TextureLoader().loadAsync(src).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

export const LOGO = "/images/brand/diwa-logo.png";
export const LOGO_WHITE = "/images/brand/diwa-logo-white.png";

export const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 4);
export const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
