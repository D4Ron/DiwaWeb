import * as THREE from "three";
import { PALETTE, buildCylinder, type PartName } from "../cylinder";
import { LOGO_WHITE, clamp01, createStage, loadLogo } from "../stage";

/**
 * The cylinder comes apart as the section scrolls. Progress is read from the
 * tall `[data-anatomy]` wrapper; the active step is written back to it as
 * `data-step`, and each `[data-part]` label is pinned to its part on screen.
 */
export const STEP_PARTS: PartName[] = ["valve", "collar", "upper", "weld", "foot"];

export async function mount(host: HTMLElement) {
  const section = host.closest<HTMLElement>("[data-anatomy]");
  if (!section) return null;
  const white = await loadLogo(LOGO_WHITE);
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
  const model = buildCylinder({ size: "12.5", color: PALETTE.electric, trim: PALETTE.sky, decal: white, segments: 96 });
  const lines = [...section.querySelectorAll<SVGLineElement>("[data-leader]")];
  const labels = [...section.querySelectorAll<HTMLElement>("[data-part]")];

  let w = 1;
  let h = 1;
  let eased = 0;
  const v = new THREE.Vector3();
  const centre = 0.47;

  // Where on each part its leader line starts, as [radius, height].
  const anchor: Record<PartName, [number, number]> = {
    valve: [0.02, 0.66], collar: [0.098, 0.68], upper: [0.157, 0.46], weld: [0.16, 0.32], lower: [0.157, 0.2], foot: [0.127, 0.03],
  };

  const stage = createStage(host, camera, {
    onResize(cw, ch) {
      w = cw;
      h = ch;
      camera.aspect = w / h;
      const need = Math.max(1.72, 0.62 / camera.aspect);
      camera.position.set(0, centre + 0.34, need / 2 / Math.tan(THREE.MathUtils.degToRad(10)));
      camera.lookAt(0, centre, 0);
      camera.updateProjectionMatrix();
    },
    onFrame({ t, dt, pointer }) {
      const rect = section.getBoundingClientRect();
      const raw = clamp01(-rect.top / Math.max(rect.height - window.innerHeight, 1));
      eased = dt ? eased + (raw - eased) * (1 - Math.exp(-dt * 7)) : raw;

      const apart = THREE.MathUtils.smoothstep(eased, 0.02, 0.3);
      model.explode(apart);
      model.group.rotation.y = -1.15 + eased * 2.1 + pointer.x * 0.12 + Math.sin(t * 0.4) * 0.03;

      const step = Math.min(STEP_PARTS.length - 1, Math.floor(clamp01((raw - 0.12) / 0.84) * STEP_PARTS.length));
      const active = String(step);
      if (section.dataset.step !== active) section.dataset.step = active;

      STEP_PARTS.forEach((part, i) => {
        const [r, y] = anchor[part];
        const right = i % 2 === 0;
        v.set(right ? r : -r, y + model.parts[part].position.y, 0).project(camera);
        const x = ((v.x + 1) / 2) * w;
        const py = ((1 - v.y) / 2) * h;
        const reach = Math.min(w * 0.17, 110);
        const label = labels[i];
        // Long names stay inside narrow screens.
        const room = (label?.offsetWidth ?? 0) + 8;
        const lx = right ? Math.min(x + reach, w - room) : Math.max(x - reach, room);
        const line = lines[i];
        if (line) {
          line.setAttribute("x1", x.toFixed(1));
          line.setAttribute("y1", py.toFixed(1));
          line.setAttribute("x2", lx.toFixed(1));
          line.setAttribute("y2", py.toFixed(1));
        }
        if (label) {
          label.style.transform = `translate(${lx.toFixed(1)}px, ${py.toFixed(1)}px) translate(${right ? "0" : "-100%"}, -50%)`;
          label.style.opacity = String(apart);
        }
        if (line) line.style.opacity = String(apart);
      });
    },
  });
  if (!stage) return null;

  stage.scene.add(model.group);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.position.set(-2, 3, 3);
  stage.scene.add(key);

  const onScroll = () => stage.draw();
  if (stage.still) {
    stage.draw();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  return {
    dispose() {
      window.removeEventListener("scroll", onScroll);
      white.dispose();
      stage.dispose();
    },
  };
}
