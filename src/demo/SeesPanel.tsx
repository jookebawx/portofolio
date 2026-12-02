import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { demo } from "../content/site";
import { useT } from "../i18n/LanguageProvider";
import {
  closestIndices,
  HSV_UNCOUNTED,
  type HashId,
  type Inspection,
  type Pixels,
} from "./hashes";
import { pixelDifference } from "./pixelDiff";

export interface SeenImage {
  pixels: Pixels;
  inspection: Inspection;
}

type View = HashId | "pixels";

const TABS: ReadonlyArray<{ id: View; label: string | null }> = [
  { id: "pHash", label: "pHash" },
  { id: "aHash", label: "aHash" },
  { id: "hsvHash", label: "HSV hash" },
  { id: "sHash", label: "sHash" },
  { id: "pixels", label: null },
];

const HUES = [30, 90, 150, 210, 270, 330];
type Rgb = readonly [number, number, number];

function hsl(h: number, s: number, l: number): Rgb {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

// One colour per hash class, in the order of hsvClass: black, gray, six faint hues, six bright
// hues, then the pixels the hash leaves uncounted.
const CLASS_RGB: ReadonlyArray<Rgb> = [
  [0, 0, 0],
  [0x8a, 0x8a, 0x86],
  ...HUES.map((h) => hsl(h, 30, 50)),
  ...HUES.map((h) => hsl(h, 95, 55)),
  [0x5c, 0x5c, 0x57],
];
const colour = (i: number): Rgb => CLASS_RGB[i] ?? [0, 0, 0];

// Fills a size × size canvas with one colour per pixel.
function paint(ctx: CanvasRenderingContext2D, size: number, rgb: (i: number) => Rgb) {
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) img.data.set([...rgb(i), 255], i * 4);
  ctx.putImageData(img, 0, 0);
}

const gray = (v: number): Rgb => [v, v, v];

function Plot({
  size,
  label,
  draw,
  crisp = true,
}: {
  size: number;
  label: string;
  draw: (ctx: CanvasRenderingContext2D) => void;
  crisp?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) draw(ctx);
  });
  return (
    <canvas
      ref={ref}
      className={crisp ? "plot plot-crisp" : "plot"}
      width={size}
      height={size}
      role="img"
      aria-label={label}
    />
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="sees-figure">
      {children}
      <figcaption>{title}</figcaption>
    </figure>
  );
}

const IMAGE = 128;

export function SeesPanel({
  original,
  copy,
  distances,
}: {
  original: SeenImage;
  copy: SeenImage;
  distances: Record<HashId, number>;
}) {
  const t = useT();
  const [view, setView] = useState<View>("pHash");
  const sides = [
    { name: t(demo.original), image: original },
    { name: t(demo.copy), image: copy },
  ];
  const pair = useMemo(
    () => closestIndices(original.inspection.segments, copy.inspection.segments),
    [original, copy],
  );
  const { diff, share } = useMemo(
    () => pixelDifference(original.pixels.data, copy.pixels.data),
    [original, copy],
  );
  const percent = Math.round(share * 100);
  const percentText = share > 0 && percent === 0 ? "<1%" : `${percent}%`;
  const hueNames = t(demo.hueNames).split("|");
  const swatches = [
    { name: t(demo.hsvBlack), rgb: colour(0) },
    { name: t(demo.hsvGray), rgb: colour(1) },
    ...HUES.map((_, i) => ({
      name: t(demo.hsvFaint).replace("{hue}", hueNames[i] ?? ""),
      rgb: colour(2 + i),
    })),
    ...HUES.map((_, i) => ({
      name: t(demo.hsvBright).replace("{hue}", hueNames[i] ?? ""),
      rgb: colour(8 + i),
    })),
  ];
  const explain: Record<HashId, string> = {
    pHash: t(demo.explainP),
    aHash: t(demo.explainA),
    hsvHash: t(demo.explainH),
    sHash: t(demo.explainS),
  };

  return (
    <section className="sees" aria-labelledby="sees-title">
      <h4 id="sees-title">{t(demo.seesTitle)}</h4>
      <div className="sees-tabs" role="group" aria-labelledby="sees-title">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
          >
            {label ?? t(demo.tabPixels)}
          </button>
        ))}
      </div>

      {view === "pHash" && (
        <>
          <p className="sees-cap">{t(demo.farAway)}</p>
          <div className="sees-row">
            {sides.map(({ name, image }) => (
              <Column key={name} title={name}>
                <Plot
                  size={32}
                  label={`${name}: ${t(demo.farAway)}`}
                  draw={(ctx) => paint(ctx, 32, (i) => gray(image.inspection.gray32[i] ?? 0))}
                />
              </Column>
            ))}
          </div>
        </>
      )}

      {view === "aHash" && (
        <div className="sees-grid">
          <span />
          <span className="sees-cap">{t(demo.gray8)}</span>
          <span className="sees-cap">{t(demo.aboveAvg)}</span>
          {sides.map(({ name, image: { inspection: ins } }) => [
            <strong key={`${name}-n`}>{name}</strong>,
            <Plot
              key={`${name}-g`}
              size={8}
              label={`${name}: ${t(demo.gray8)}`}
              draw={(ctx) => paint(ctx, 8, (i) => gray(ins.gray8[i] ?? 0))}
            />,
            <Plot
              key={`${name}-b`}
              size={8}
              label={`${name}: ${t(demo.aboveAvg)}, ${ins.aBits.reduce((a, b) => a + b, 0)} / 64`}
              draw={(ctx) =>
                paint(ctx, 8, (i) => (ins.aBits[i] ? [243, 238, 230] : [14, 14, 14]))
              }
            />,
          ])}
        </div>
      )}

      {view === "hsvHash" && (
        <>
          <div className="sees-row">
            {sides.map(({ name, image: { inspection: ins } }) => (
              <Column key={name} title={name}>
                <Plot
                  size={IMAGE}
                  label={`${name}: HSV hash, ${ins.hsvValues.join(" ")}`}
                  draw={(ctx) =>
                    paint(ctx, IMAGE, (i) => colour(ins.hsvClass[i] ?? HSV_UNCOUNTED))
                  }
                />
              </Column>
            ))}
          </div>
          <div className="sees-scroll">
            <table className="hsv-table">
              <thead>
                <tr>
                  <td aria-hidden="true" />
                  {swatches.map(({ name, rgb }) => (
                    <th key={name} scope="col">
                      <span
                        className="hsv-swatch"
                        role="img"
                        aria-label={name}
                        title={name}
                        style={{ background: `rgb(${rgb.join(" ")})` }}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sides.map(({ name, image }, row) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {image.inspection.hsvValues.map((v, i) => (
                      <td
                        key={i}
                        data-diff={
                          v !== sides[1 - row]?.image.inspection.hsvValues[i] ? "" : undefined
                        }
                      >
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {view === "sHash" && (
        <div className="sees-row">
          {sides.map(({ name, image }, row) => {
            const { segments } = image.inspection;
            const closest = pair ? (row ? pair.right : pair.left) : -1;
            const caption = t(demo.segmentsOf)
              .replace("{name}", name)
              .replace("{n}", String(segments.length));
            const outline = (ctx: CanvasRenderingContext2D, i: number) => {
              const s = segments[i];
              if (s) ctx.strokeRect(s.x0 + 1, s.y0 + 1, s.x1 - s.x0 - 2, s.y1 - s.y0 - 2);
            };
            return (
              <Column key={name} title={caption}>
                <Plot
                  size={IMAGE}
                  crisp={false}
                  label={caption}
                  draw={(ctx) => {
                    const { data, width, height } = image.pixels;
                    ctx.putImageData(
                      new ImageData(new Uint8ClampedArray(data), width, height),
                      0,
                      0,
                    );
                    ctx.fillStyle = "rgb(14 14 14 / 0.62)";
                    ctx.fillRect(0, 0, width, height);
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = "#F3EEE6";
                    ctx.setLineDash([4, 3]);
                    segments.forEach((_, i) => i !== closest && outline(ctx, i));
                    ctx.setLineDash([]);
                    outline(ctx, closest);
                  }}
                />
              </Column>
            );
          })}
        </div>
      )}

      {view === "pixels" && (
        <div className="sees-diff">
          <Column title={t(demo.tabPixels)}>
            <Plot
              size={IMAGE}
              crisp={false}
              label={`${t(demo.tabPixels)}: ${percentText}`}
              draw={(ctx) => paint(ctx, IMAGE, (i) => gray(Math.min(255, (diff[i] ?? 0) * 2)))}
            />
          </Column>
          <div className="sees-legend">
            <div className="legend-steps" aria-hidden="true">
              {[0, 64, 128, 192, 255].map((v) => (
                <span key={v} style={{ background: `rgb(${v} ${v} ${v})` }} />
              ))}
            </div>
            <div className="legend-labels">
              <span>{t(demo.unchanged)}</span>
              <span>{t(demo.largeChange)}</span>
            </div>
            <p className="sees-cap">{t(demo.changedShare)}</p>
            <p className="sees-big" data-pixels-changed>
              {percentText}
            </p>
          </div>
        </div>
      )}

      <p className="sees-explain" data-explain>
        {view === "pixels"
          ? t(demo.explainPixels)
          : explain[view].replace("{n}", String(distances[view]))}
      </p>
      {view === "pHash" && <p className="sees-tech">{t(demo.explainPTech)}</p>}
    </section>
  );
}
