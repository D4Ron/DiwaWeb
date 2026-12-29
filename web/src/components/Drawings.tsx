import type { CSSProperties } from "react";

/**
 * Line drawings that draw themselves when their `.reveal`/`.stagger`/
 * `.process` ancestor scrolls in (see `.draw` in site.css). Every stroke
 * has pathLength 1 so one dash rule fits them all. Decorative: the text next
 * to them carries the meaning.
 */

function Strokes({ d, from = 0, gap = 0.09 }: { d: string[]; from?: number; gap?: number }) {
  return (
    <>
      {d.map((path, i) => (
        <path
          key={i}
          d={path}
          pathLength={1}
          className="draw"
          style={{ ["--n" as string]: `${(from + i * gap).toFixed(2)}s` } as CSSProperties}
        />
      ))}
    </>
  );
}

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`;

const ICONS = {
  supply: [circle(20, 23, 13), circle(20, 23, 5), "M20 36H44"],
  cut: [circle(24, 29, 13), "M24 4V20", "M18 14L24 20L30 14"],
  weld: ["M8 6L22 20L18 24L4 10", "M4 40H44", "M26 32V40", "M24 26L26 29", "M32 26L29 30", "M36 33L32 34"],
  inspect: [circle(20, 20, 13), "M30 30L43 43", "M14 20L19 25L27 15"],
  gauge: [circle(24, 22, 16), "M24 22L33 14", "M24 6V10", "M8 22H12", "M36 22H40", "M24 38V44", "M16 44H32"],
  spray: ["M8 12H26V20H17L14 40H6L10 20H8Z", "M26 16H31", "M36 10L43 6", "M36 16H45", "M36 22L43 26"],
  mark: ["M6 22L22 6H40V24L24 40Z", circle(32, 14, 3), "M15 24L22 31", "M20 19L27 26"],
  truck: ["M3 10H27V33H3Z", "M27 18H36L44 26V33H27", circle(12, 35, 5), circle(35, 35, 5)],
  intake: ["M24 4V26", "M15 18L24 27L33 18", "M5 28V42H43V28"],
  repair: ["M41 12L34 19L29 14L36 7A11 11 0 0 0 22 21L6 37L11 42L27 26A11 11 0 0 0 41 12Z"],
  approve: ["M24 4L41 10V23C41 33 34 40 24 44C14 40 7 33 7 23V10Z", "M16 23L22 29L33 17"],
  cylinder: ["M12 18C12 13 17 12 24 12S36 13 36 18V36C36 40 31 41 24 41S12 40 12 36Z", "M12 27H36", "M17 12V5H31V12", "M15 40V45H33V40"],
  loop: ["M40 20A17 17 0 0 0 9 17", "M9 7V17H19", "M8 28A17 17 0 0 0 39 31", "M39 41V31H29"],
  bubble: [circle(17, 30, 11), circle(34, 18, 7), circle(37, 36, 4), circle(18, 9, 4)],
  cage: ["M6 8H42V42H6Z", "M6 25H42", "M15 8V42", "M24 8V42", "M33 8V42"],
} as const;

export type IconName = keyof typeof ICONS;

export const STEP_ICONS: Record<"production" | "requalification", IconName[]> = {
  production: ["supply", "cut", "weld", "inspect", "gauge", "spray", "mark", "truck"],
  requalification: ["intake", "inspect", "gauge", "repair", "spray", "mark", "approve", "truck"],
};

export const LINE_ICONS: Record<"manufacturing" | "requalification" | "co2" | "accessories", IconName> = {
  manufacturing: "cylinder",
  requalification: "loop",
  co2: "bubble",
  accessories: "cage",
};

export function LineIcon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={`line-art ${className}`}>
      <Strokes d={[...ICONS[name]]} />
    </svg>
  );
}

/** The cylinder as a dimensioned elevation. Also the fallback under the 3D hero. */
export function Blueprint({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 340 450" aria-hidden className={`line-art ${className}`}>
      <Strokes
        gap={0.12}
        d={[
          "M80 150C80 120 120 110 160 110S240 120 240 150V350C240 380 200 390 160 390S80 380 80 350Z",
          "M80 250H240",
          "M112 114V66M208 114V66",
          "M106 66H214",
          "M128 82H192V98H128Z",
          "M151 108V88H169V108M147 88H173",
          "M98 382L95 406H225L222 382",
        ]}
      />
      <g className="fine">
        <Strokes
          from={0.7}
          d={["M160 40V424", "M270 66V406", "M262 66H278M262 406H278", "M80 430H240", "M80 422V438M240 422V438", "M214 66H258M225 406H258"]}
        />
      </g>
    </svg>
  );
}

const ART = {
  about: {
    d: [
      "M20 290H460", "M50 290V170L110 130V170L170 130V170L230 130V170L290 130V290", "M320 290V80H346V290", "M362 290V110H384V290",
      "M80 290V230H130V290", "M160 210H190V240H160ZM210 210H240V240H210Z", "M400 290V240H440V290", "M333 66C333 50 350 50 350 36M373 96C373 80 390 80 390 66",
    ],
    fine: ["M20 310H460", "M50 304V316M290 304V316M460 304V316", "M290 170H320"],
  },
  sustainability: {
    d: [
      "M368 120A150 150 0 0 0 116 104", "M112 58V108H162", "M112 240A150 150 0 0 0 364 256", "M368 302V252H318",
      "M196 160C196 142 214 138 240 138S284 142 284 160V226C284 240 266 244 240 244S196 240 196 226Z", "M196 192H284", "M216 138V116H264V138", "M206 242V254H274V242",
      "M300 210C300 180 330 168 356 172C356 202 334 220 300 210ZM300 210L336 188",
    ],
    fine: [circle(240, 180, 172)],
  },
  careers: {
    d: [
      "M110 220C110 130 170 90 240 90S370 130 370 220", "M80 220H400C410 220 410 244 400 244H80C70 244 70 220 80 220Z", "M206 94V190M274 94V190", "M206 94C206 76 274 76 274 94",
      "M130 244C130 300 180 330 240 330S350 300 350 244",
    ],
    fine: ["M240 60V344", "M80 268H400", "M80 260V276M400 260V276"],
  },
  contact: {
    d: [
      "M240 300C190 236 170 206 170 170A70 70 0 0 1 310 170C310 206 290 236 240 300Z", circle(240, 170, 26),
      "M130 110A130 130 0 0 0 130 230", "M350 110A130 130 0 0 1 350 230", "M96 84A180 180 0 0 0 96 256", "M384 84A180 180 0 0 1 384 256",
    ],
    fine: ["M60 316H420", "M150 300L240 332L330 300"],
  },
  news: {
    d: [
      "M90 60H350V310H110C98 310 90 302 90 290Z", "M350 120H390V290C390 302 382 310 370 310H350", "M120 92H320", "M120 122H210V200H120Z",
      "M232 126H320M232 148H320M232 170H320M232 192H290", "M120 226H320M120 248H320M120 270H270",
    ],
    fine: ["M90 334H390", "M90 326V342M390 326V342"],
  },
} as const;

export type ArtName = keyof typeof ART | "products";

export function PageArt({ name, className = "" }: { name: ArtName; className?: string }) {
  if (name === "products") return <Blueprint className={className} />;
  const { d, fine } = ART[name];
  return (
    <svg viewBox="0 0 480 360" aria-hidden className={`line-art ${className}`}>
      <Strokes d={[...d]} gap={0.12} />
      <g className="fine">
        <Strokes d={[...fine]} from={0.8} />
      </g>
    </svg>
  );
}

/** The requalification circuit: a cylinder travelling round its four stages. */
export function LoopDrawing({ stages, caption }: { stages: string[]; caption: string }) {
  const at = [
    [200, 40, "middle", -22], [360, 204, "start", 0], [200, 360, "middle", 34], [40, 204, "end", 0],
  ] as const;
  return (
    <svg viewBox="-130 -10 660 420" role="img" aria-label={`${caption} : ${stages.join(", ")}`} className="line-art loop-art">
      <Strokes d={[circle(200, 200, 160)]} />
      <g className="fine"><Strokes d={[circle(200, 200, 118)]} from={0.4} /></g>
      <g transform="translate(132 132) scale(2.85)" strokeWidth={0.8}>
        <Strokes d={[...ICONS.cylinder]} from={0.6} gap={0.2} />
      </g>
      <g className="loop-runner">
        <g transform="translate(200 40)">
          <circle r="25" className="loop-puck" />
          <path d="M-8 -6C-8 -10 -4 -10 0 -10S8 -10 8 -6V8C8 11 4 12 0 12S-8 11 -8 8ZM-8 1H8M-5 -10V-15H5V-10" />
        </g>
      </g>
      {at.map(([x, y, anchor, dy], i) => (
        <g key={stages[i]}>
          <circle cx={x} cy={y} r="6" className="loop-dot" />
          <text x={x + (anchor === "start" ? 20 : anchor === "end" ? -20 : 0)} y={y + (dy || 6)} textAnchor={anchor}>
            {stages[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}
