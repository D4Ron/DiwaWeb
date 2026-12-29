import * as THREE from "three";
import { PALETTE, buildCylinder } from "../cylinder";
import { LOGO, LOGO_WHITE, contactShadow, createStage, easeOut, loadLogo } from "../stage";

/** Three cylinders that assemble themselves on arrival, then can be spun by dragging. */
export async function mount(host: HTMLElement) {
  const [dark, white] = await Promise.all([loadLogo(LOGO), loadLogo(LOGO_WHITE)]);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);

  const rig = new THREE.Group();
  const models = [
    { m: buildCylinder({ size: "50", color: PALETTE.pearl, trim: PALETTE.sky, decal: dark }), x: -0.24, z: -0.3, ry: 0.32, delay: 0.25 },
    { m: buildCylinder({ size: "12.5", color: PALETTE.electric, decal: white }), x: 0.12, z: 0.16, ry: -0.14, delay: 0 },
    { m: buildCylinder({ size: "6", color: PALETTE.lilac, trim: PALETTE.lilac, decal: dark }), x: 0.5, z: -0.12, ry: -0.4, delay: 0.45 },
  ];

  let spin = 0;
  let velocity = 0;
  let grabbed: number | null = null;

  const stage = createStage(host, camera, {
    onResize(w, h) {
      camera.aspect = w / h;
      // Fit the group by width on narrow hosts, by height on wide ones.
      const need = Math.max(1.78, 1.36 / camera.aspect);
      const dist = need / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.set(0.1, 0.92, dist);
      camera.lookAt(0.1, 0.67, 0);
      camera.updateProjectionMatrix();
    },
    onFrame({ t, dt, pointer }) {
      if (grabbed === null) {
        velocity *= Math.exp(-dt * 2.2);
        spin += velocity * dt;
        spin *= Math.exp(-dt * 0.5); // eases back so the logos face forward again
      }
      rig.rotation.y = pointer.x * 0.16 + Math.sin(t * 0.35) * 0.09;
      rig.rotation.x = pointer.y * 0.03;
      for (const { m, ry, delay } of models) {
        const p = easeOut((t - delay) / 1.9);
        m.explode((1 - p) * 0.9);
        m.group.rotation.y = ry + spin + (1 - p) * 2.4;
      }
    },
  });
  if (!stage) return null;

  for (const { m, x, z } of models) {
    m.group.position.set(x, 0, z);
    rig.add(m.group);
    const s = contactShadow(0.34);
    s.position.x = x;
    s.position.z = z;
    rig.add(s);
  }
  stage.scene.add(rig);
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(-2, 3, 3);
  stage.scene.add(key);

  const down = (e: PointerEvent) => {
    grabbed = e.clientX;
    host.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (grabbed === null) return;
    const d = (e.clientX - grabbed) * 0.009;
    grabbed = e.clientX;
    spin += d;
    velocity = d * 50;
  };
  const up = () => (grabbed = null);
  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", up);
  if (stage.still) stage.draw();

  return {
    dispose() {
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      dark.dispose();
      white.dispose();
      stage.dispose();
    },
  };
}
