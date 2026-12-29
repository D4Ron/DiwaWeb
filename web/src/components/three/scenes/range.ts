import * as THREE from "three";
import { PALETTE, SIZES, buildCylinder, type SizeKey } from "../cylinder";
import { LOGO, LOGO_WHITE, clamp01, contactShadow, createStage, easeOut, loadLogo } from "../stage";

/**
 * The five sizes to scale. The camera is orthographic and the host is split
 * into five equal columns, so the HTML labels underneath line up exactly.
 */
const ORDER: { size: SizeKey; color: number; trim: number; light?: boolean }[] = [
  { size: "3", color: PALETTE.sky, trim: PALETTE.sky },
  { size: "6", color: PALETTE.lilac, trim: PALETTE.lilac },
  { size: "12.5", color: PALETTE.electric, trim: PALETTE.electric, light: true },
  { size: "25", color: PALETTE.pearl, trim: PALETTE.lilac },
  { size: "50", color: PALETTE.pearl, trim: PALETTE.sky },
];

export async function mount(host: HTMLElement) {
  const [dark, white] = await Promise.all([loadLogo(LOGO), loadLogo(LOGO_WHITE)]);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const items = ORDER.map((o) => ({
    ...o,
    model: buildCylinder({ size: o.size, color: o.color, trim: o.trim, decal: o.light ? white : dark }),
    lift: 0,
    turn: 0,
  }));
  const shadows: THREE.Mesh[] = [];
  let hover = -1;
  let start: number | null = null;

  const stage = createStage(host, camera, {
    onResize(w, h) {
      // Tall enough for the 50 kg, wide enough that two neighbours never touch.
      const vh = Math.max(1.62, (5 * 0.43) / (w / h));
      const vw = vh * (w / h);
      camera.left = -vw / 2;
      camera.right = vw / 2;
      camera.bottom = -0.07;
      camera.top = vh - 0.07;
      camera.updateProjectionMatrix();
      items.forEach((it, i) => (it.model.group.position.x = ((i + 0.5) / 5 - 0.5) * vw));
      shadows.forEach((s, i) => (s.position.x = items[i].model.group.position.x));
    },
    onFrame({ t, dt }) {
      start ??= dt ? t : -60;
      items.forEach((it, i) => {
        const p = easeOut((t - start! - i * 0.13) / 1.5);
        const target = hover === i ? 1 : 0;
        it.lift += (target - it.lift) * (1 - Math.exp(-dt * 7));
        it.turn += it.lift * dt * 1.6;
        if (!target) it.turn += (Math.round(it.turn / (Math.PI * 2)) * Math.PI * 2 - it.turn) * (1 - Math.exp(-dt * 3));
        it.model.group.position.y = (1 - p) * 0.9 + it.lift * 0.045;
        it.model.group.rotation.y = it.turn + (1 - p) * 3 + Math.sin(t * 0.5 + i) * 0.07;
        it.model.explode(it.lift * 0.16);
        const sh = shadows[i];
        sh.scale.setScalar(clamp01(p) * (1 - it.lift * 0.12) + 0.001);
      });
    },
  });
  if (!stage) return null;

  // A slight downward tilt so the tops read as round.
  const tilt = new THREE.Group();
  tilt.rotation.x = 0.12;
  for (const it of items) {
    const s = contactShadow(SIZES[it.size].r * 1.7);
    tilt.add(it.model.group, s);
    shadows.push(s);
  }
  stage.scene.add(tilt);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.position.set(-2, 3, 3);
  stage.scene.add(key);

  const cols = host.parentElement?.querySelectorAll<HTMLElement>("[data-size]") ?? [];
  const over = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    hover = Math.min(4, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 5)));
    cols.forEach((c, i) => c.toggleAttribute("data-on", i === hover));
  };
  const out = () => {
    hover = -1;
    cols.forEach((c) => c.removeAttribute("data-on"));
  };
  host.addEventListener("pointermove", over);
  host.addEventListener("pointerdown", over);
  host.addEventListener("pointerleave", out);
  if (stage.still) stage.draw();

  return {
    dispose() {
      host.removeEventListener("pointermove", over);
      host.removeEventListener("pointerdown", over);
      host.removeEventListener("pointerleave", out);
      dark.dispose();
      white.dispose();
      stage.dispose();
    },
  };
}
