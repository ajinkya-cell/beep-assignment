/**
 * A smooth progressive blur along the bottom of the screen: content softens and
 * fades as it reaches the edge instead of being cut off. Stacked layers, each a
 * stronger blur masked to a narrower band, so the blur ramps up without steps.
 */
const LAYERS = [0.5, 1, 2, 4, 8, 16];

export function ProgressiveBlur() {
  return (
    <div aria-hidden className="progressive-blur">
      <div className="progressive-blur__frame">
        {LAYERS.map((px, i) => (
          <div
            key={px}
            className="progressive-blur__layer"
            style={{
              backdropFilter: `blur(${px}px)`,
              WebkitBackdropFilter: `blur(${px}px)`,
              // each layer covers a band that starts a little lower than the one before
              maskImage: `linear-gradient(to bottom, transparent ${i * 12.5}%, #000 ${(i + 1) * 12.5}%, #000 ${(i + 3) * 12.5}%, transparent ${(i + 4) * 12.5}%)`,
              WebkitMaskImage: `linear-gradient(to bottom, transparent ${i * 12.5}%, #000 ${(i + 1) * 12.5}%, #000 ${(i + 3) * 12.5}%, transparent ${(i + 4) * 12.5}%)`,
            }}
          />
        ))}
        <div className="progressive-blur__tint" />
      </div>
    </div>
  );
}
