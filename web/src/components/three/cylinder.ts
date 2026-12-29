import * as THREE from "three";

/**
 * A gas cylinder, modelled from its real parts so it can be taken apart:
 * foot ring, two pressed shells, the weld between them, the collar that
 * guards the valve, and the valve. Dimensions are in metres and follow the
 * usual proportions of each size; they are illustrative, not a drawing.
 */

export type SizeKey = "3" | "6" | "12.5" | "25" | "50";

export const SIZES: Record<SizeKey, { r: number; h: number }> = {
  "3": { r: 0.115, h: 0.27 },
  "6": { r: 0.15, h: 0.36 },
  "12.5": { r: 0.157, h: 0.55 },
  "25": { r: 0.187, h: 0.8 },
  "50": { r: 0.187, h: 1.22 },
};

export const PALETTE = {
  electric: 0x1d3df5,
  sky: 0x7cc7ff,
  lilac: 0xb9a5ff,
  pearl: 0xf4f7ff,
  ink: 0x0a1240,
};

export const PARTS = ["valve", "collar", "upper", "weld", "lower", "foot"] as const;
export type PartName = (typeof PARTS)[number];

export type CylinderModel = {
  group: THREE.Group;
  parts: Record<PartName, THREE.Group>;
  /** Overall height, foot to top of collar. */
  height: number;
  /** 0 assembled, 1 fully apart. */
  explode: (amount: number) => void;
};

const FOOT = 0.045;
const COLLAR = 0.115;

/** Half-ellipse dome profile, 2:1 like a pressed end. */
function dome(r: number, y: number, dir: 1 | -1, steps = 20) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * r, y + dir * Math.sin(a) * r * 0.5));
  }
  return pts;
}

/** Extruded ring segment standing on the y axis. */
function arcBand(r: number, t: number, y0: number, y1: number, from: number, to: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, from, to, false);
  s.absarc(0, 0, r - t, to, from, true);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: y1 - y0,
    curveSegments: 40,
    bevelEnabled: true,
    bevelSize: 0.0012,
    bevelThickness: 0.0012,
    bevelSegments: 2,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

export function paint(color: THREE.ColorRepresentation) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.12,
    roughness: 0.3,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    side: THREE.DoubleSide,
  });
}

export const brass = () =>
  new THREE.MeshStandardMaterial({ color: 0xd9b265, metalness: 1, roughness: 0.28 });

export function buildCylinder({
  size,
  color,
  trim,
  decal,
  segments = 72,
}: {
  size: SizeKey;
  color: THREE.ColorRepresentation;
  /** Collar and foot ring colour. Defaults to the body colour. */
  trim?: THREE.ColorRepresentation;
  decal?: THREE.Texture;
  segments?: number;
}): CylinderModel {
  const { r, h } = SIZES[size];
  const body = paint(color);
  const trimMat = trim === undefined ? body : paint(trim);
  const metal = brass();

  const d = r * 0.5; // dome depth
  const y0 = FOOT; // bottom of the shell
  const wall0 = y0 + d;
  const wall1 = y0 + h - d;
  const mid = (wall0 + wall1) / 2;
  const top = y0 + h;

  const group = new THREE.Group();
  const parts = Object.fromEntries(
    PARTS.map((name) => {
      const g = new THREE.Group();
      g.name = name;
      group.add(g);
      return [name, g];
    }),
  ) as Record<PartName, THREE.Group>;

  const add = (part: PartName, geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    parts[part].add(m);
    return m;
  };

  // shells
  add("lower", new THREE.LatheGeometry([...dome(r, wall0, -1).reverse(), new THREE.Vector2(r, mid)], segments), body);
  add("upper", new THREE.LatheGeometry([new THREE.Vector2(r, mid), ...dome(r, wall1, 1)], segments), body);

  // weld bead
  const bead = new THREE.TorusGeometry(r, 0.0032, 10, segments);
  bead.rotateX(Math.PI / 2);
  bead.translate(0, mid, 0);
  add("weld", bead, body);

  // foot ring, slightly flared with a rolled lip
  const fr = r * 0.8;
  add(
    "foot",
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(fr * 0.985, y0 + d * 0.42),
        new THREE.Vector2(fr, y0 * 0.5),
        new THREE.Vector2(fr * 1.02, 0.006),
        new THREE.Vector2(fr * 1.0, 0),
        new THREE.Vector2(fr * 0.96, 0.004),
        new THREE.Vector2(fr * 0.955, y0 * 0.5),
        new THREE.Vector2(fr * 0.94, y0 + d * 0.42),
      ],
      segments,
    ),
    trimMat,
  );

  // collar: base band, uprights leaving hand slots, rolled top rim.
  // Open at the back so a regulator can be fitted.
  const cr = Math.min(r * 0.62, 0.1);
  const base = top - d * 0.22;
  const open = 0.42;
  const from = Math.PI / 2 + open;
  const to = Math.PI / 2 + Math.PI * 2 - open;
  const t = 0.004;
  add("collar", arcBand(cr, t, base, base + COLLAR * 0.42, from, to), trimMat);
  add("collar", arcBand(cr, t, base + COLLAR * 0.78, base + COLLAR, from, to), trimMat);
  const span = to - from;
  for (const [a, w] of [[0, 0.09], [0.29, 0.14], [0.57, 0.14], [0.91, 0.09]] as const) {
    add("collar", arcBand(cr, t, base + COLLAR * 0.4, base + COLLAR * 0.8, from + span * a, from + span * (a + w)), trimMat);
  }
  const rim = new THREE.TorusGeometry(cr - t / 2, 0.0052, 12, 80, span);
  rim.rotateZ(from);
  rim.rotateX(-Math.PI / 2);
  rim.translate(0, base + COLLAR, 0);
  add("collar", rim, trimMat);

  // valve
  const v = top - 0.006;
  add(
    "valve",
    new THREE.LatheGeometry(
      [
        [0, 0], [0.02, 0], [0.02, 0.012], [0.0145, 0.014], [0.0145, 0.04], [0.0185, 0.043],
        [0.0185, 0.056], [0.012, 0.059], [0.012, 0.07], [0, 0.07],
      ].map(([x, y]) => new THREE.Vector2(x, v + y)),
      36,
    ),
    metal,
  );
  const outlet = new THREE.CylinderGeometry(0.0085, 0.0085, 0.036, 24);
  outlet.rotateX(Math.PI / 2);
  outlet.translate(0, v + 0.03, 0.022);
  add("valve", outlet, metal);
  const nut = new THREE.CylinderGeometry(0.0125, 0.0125, 0.01, 6);
  nut.rotateX(Math.PI / 2);
  nut.translate(0, v + 0.03, 0.034);
  add("valve", nut, metal);

  // Diwa's logo, untouched, on the upper half
  if (decal) {
    const hh = Math.min((wall1 - mid) * 0.8, 0.15);
    const img = decal.image as { width: number; height: number };
    const theta = (hh * (img.width / img.height)) / r;
    const patch = new THREE.CylinderGeometry(r * 1.004, r * 1.004, hh, 40, 1, true, -theta / 2, theta);
    patch.translate(0, mid + (wall1 - mid) * 0.52, 0);
    const m = add(
      "upper",
      patch,
      new THREE.MeshStandardMaterial({ map: decal, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    m.renderOrder = 2;
  }

  const height = base + COLLAR;
  const travel: Record<PartName, number> = {
    valve: 0.4, collar: 0.25, upper: 0.1, weld: 0, lower: -0.1, foot: -0.24,
  };
  const explode = (amount: number) => {
    for (const name of PARTS) parts[name].position.y = travel[name] * amount;
  };

  return { group, parts, height, explode };
}
