/**
 * First-visit loader: Diwa's drop fills from the bottom the way a cylinder
 * does, then the panel lifts away.
 *
 * Deliberately server-rendered and CSS-driven:
 *  - it is hidden unless `html.js` is set, so without JavaScript it never
 *    appears and never covers content;
 *  - it dismisses itself by CSS animation at ~1.75s, so slow hydration or a
 *    script error cannot leave the page stuck behind it;
 *  - the inline script in the layout adds `html.seen` on later navigations
 *    in the same session, and under reduced motion, which hides it outright.
 */
export function Loader({ label }: { label: string }) {
  const mask = {
    WebkitMaskImage: "url(/images/brand/diwa-drop.png)",
    maskImage: "url(/images/brand/diwa-drop.png)",
    WebkitMaskSize: "contain",
    maskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
  } as const;

  return (
    <div className="diwa-loader" role="status" aria-label={label}>
      <div className="diwa-loader-mark">
        <div className="relative h-[84px] w-[84px]">
          {/* empty drop */}
          <div className="absolute inset-0 bg-white/12" style={mask} />
          {/* rising fill */}
          <div className="absolute inset-0 overflow-hidden" style={mask}>
            <div className="diwa-loader-fill from-indigo-light to-indigo absolute inset-0 bg-gradient-to-t" />
          </div>
        </div>
        <span className="diwa-loader-word">DIWA INDUSTRIES</span>
      </div>
    </div>
  );
}
