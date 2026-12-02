import { useEffect, useMemo, useRef, useState } from "react";
import type { Localized } from "../content/i18n";
import { demo } from "../content/site";
import { useT } from "../i18n/LanguageProvider";
import { bitDiff } from "./bitDiff";
import {
  applyManipulations,
  INITIAL,
  MANIPULATIONS,
  type Manipulation,
  NEUTRAL,
  PRESETS,
  type Preset,
  presetSettings,
  type Settings,
} from "./manipulate";
import {
  closestSegments,
  evaluateGate,
  GATE,
  type Hashes,
  type HashId,
  inspect,
  type Pixels,
} from "./hashes";
import { SeesPanel, type SeenImage } from "./SeesPanel";

// Names as the research code's Gate inspector shows them.
const HASH_LABEL: Record<HashId, string> = {
  pHash: "pHash",
  aHash: "aHash",
  hsvHash: "HSV hash",
  sHash: "sHash",
};

const SIZE = 128;

type Source = "sample" | "different" | "own";

// Counts how often a value changes after it first has one, so the first paint never counts.
function useChanges(value: unknown): number {
  const previous = useRef(value);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (previous.current !== undefined && previous.current !== value) setCount((n) => n + 1);
    previous.current = value;
  }, [value]);
  return count;
}

function DistanceCell({ value }: { value: number | undefined }) {
  const changes = useChanges(value);
  return (
    <td>
      {changes > 0 && <span key={changes} className="flash-fill" aria-hidden="true" />}
      {value ?? "–"}
    </td>
  );
}

// One difference grid per hash. sHash shows its closest pair of segments, the pair its distance
// is measured on.
function bitGrids({ original, copy }: { original: Hashes; copy: Hashes }) {
  const closest = closestSegments(original.sHash, copy.sHash);
  const grids: { id: HashId; a: Uint8Array; b: Uint8Array; note?: Localized }[] = [
    { id: "pHash", a: original.pHash, b: copy.pHash },
    { id: "aHash", a: original.aHash, b: copy.aHash },
    { id: "hsvHash", a: original.hsvHash, b: copy.hsvHash, note: demo.hsvNote },
  ];
  if (closest) {
    grids.push({ id: "sHash", a: closest.left, b: closest.right, note: demo.sHashNote });
  }
  return grids;
}

function drawProcedural(ctx: CanvasRenderingContext2D, seed: number) {
  let s = seed;
  const rand = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  ctx.fillStyle = `hsl(${Math.floor(rand() * 360)} 45% 30%)`;
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = `hsl(${Math.floor(rand() * 360)} ${50 + rand() * 50}% ${25 + rand() * 50}%)`;
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const r = 14 + rand() * 34;
    if (i % 2) {
      ctx.fillRect(x - r, y - r / 2, r * 2, r);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function toPixels(ctx: CanvasRenderingContext2D): Pixels {
  const { data, width, height } = ctx.getImageData(0, 0, SIZE, SIZE);
  return { data, width, height };
}

// One control, drawn from its table entry. Branches on the kind, never on the id.
function Control({
  m,
  value,
  onChange,
}: {
  m: Manipulation;
  value: number;
  onChange: (value: number) => void;
}) {
  const t = useT();
  const id = `demo-${m.id}`;
  if (m.kind === "toggle") {
    return (
      <button
        type="button"
        className="button toggle"
        aria-pressed={value === 1}
        onClick={() => onChange(value === 1 ? 0 : 1)}
      >
        {t(m.label)}
      </button>
    );
  }
  if (m.kind === "choice") {
    return (
      <div className="choice" role="group" aria-labelledby={id}>
        <span id={id} className="choice-label">
          {t(m.label)}
        </span>
        <div className="choice-buttons">
          {m.choices.map((c) => (
            <button
              key={c}
              type="button"
              className="button"
              aria-pressed={value === c}
              onClick={() => onChange(c)}
            >
              {c}
              {m.unit}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="slider">
      <label htmlFor={id}>{t(m.label)}</label>
      <input
        id={id}
        type="range"
        min={m.min}
        max={m.max}
        step={m.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="value">
        {value}
        {m.unit}
      </span>
    </div>
  );
}

export function HashDemo() {
  const t = useT();
  const [source, setSource] = useState<Source>("sample");
  const [controls, setControls] = useState<Settings>(INITIAL);
  // The chosen example, until any control is changed by hand.
  const [preset, setPreset] = useState<string | null>(null);
  const [own, setOwn] = useState<HTMLImageElement | null>(null);
  const [seen, setSeen] = useState<{ original: SeenImage; copy: SeenImage } | null>(null);
  const hashes = useMemo(
    () =>
      seen && { original: seen.original.inspection.hashes, copy: seen.copy.inspection.hashes },
    [seen],
  );
  const result = useMemo(
    () => (hashes ? evaluateGate(hashes.original, hashes.copy) : null),
    [hashes],
  );
  const verdictFlips = useChanges(result?.passes);
  const within = result?.rows.filter((r) => r.passes) ?? [];
  const originalRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLCanvasElement>(null);
  // The original only changes when the picture does, so its hashes are computed once per picture.
  const originalSeen = useRef<{ image: HTMLImageElement | null; seen: SeenImage } | null>(null);

  useEffect(() => {
    const oc = originalRef.current?.getContext("2d", { willReadFrequently: true });
    const cc = copyRef.current?.getContext("2d", { willReadFrequently: true });
    if (!oc || !cc) return;
    const paint = (
      ctx: CanvasRenderingContext2D,
      seed: number,
      image: HTMLImageElement | null,
    ) => {
      if (image) ctx.drawImage(image, 0, 0, SIZE, SIZE);
      else drawProcedural(ctx, seed);
    };
    const ownImage = source === "own" ? own : null;
    paint(oc, 1, ownImage);

    const scratch = document.createElement("canvas");
    scratch.width = scratch.height = SIZE;
    const sc = scratch.getContext("2d", { willReadFrequently: true });
    if (!sc) return;
    paint(sc, source === "different" ? 7 : 1, ownImage);

    cc.clearRect(0, 0, SIZE, SIZE);
    cc.drawImage(applyManipulations(scratch, controls, SIZE), 0, 0);

    if (originalSeen.current?.image !== ownImage) {
      const pixels = toPixels(oc);
      originalSeen.current = { image: ownImage, seen: { pixels, inspection: inspect(pixels) } };
    }
    const copyPixels = toPixels(cc);
    setSeen({
      original: originalSeen.current.seen,
      copy: { pixels: copyPixels, inspection: inspect(copyPixels) },
    });
  }, [source, own, controls]);

  function choose(p: Preset) {
    setControls(presetSettings(p));
    setSource(p.different ? "different" : "sample");
    setPreset(p.id);
  }

  function onFile(file: File | undefined) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setOwn(img);
      setSource("own");
      setPreset(null);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }

  return (
    <div className="demo">
      <h3>{t(demo.title)}</h3>
      <p className="lead">{t(demo.intro)}</p>
      <p className="muted">{t(demo.rule)}</p>

      <div className="demo-stage">
        <div className="demo-images">
          <figure>
            <canvas
              ref={originalRef}
              width={SIZE}
              height={SIZE}
              role="img"
              aria-label={t(demo.alt)}
            />
            <figcaption>{t(demo.original)}</figcaption>
          </figure>
          <figure>
            <canvas
              ref={copyRef}
              width={SIZE}
              height={SIZE}
              role="img"
              aria-label={t(demo.alt)}
            />
            <figcaption>{t(demo.copy)}</figcaption>
          </figure>
        </div>
        {seen && result && (
          <SeesPanel
            original={seen.original}
            copy={seen.copy}
            distances={
              Object.fromEntries(result.rows.map((r) => [r.id, r.distance])) as Record<
                HashId,
                number
              >
            }
          />
        )}
      </div>

      {result && (
        <p className="demo-readout" role="group" aria-label={t(demo.readoutLabel)}>
          {result.rows.map((r) => (
            <span key={r.id}>
              <span className="muted">{HASH_LABEL[r.id]}</span> <strong>{r.distance}</strong>
            </span>
          ))}
          <strong className="readout-verdict">
            {t(result.passes ? demo.readoutPass : demo.readoutFail)}
          </strong>
        </p>
      )}

      <fieldset className="demo-group">
        <legend>{t(demo.presetsHeading)}</legend>
        <div className="demo-switches">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="button"
              aria-pressed={preset === p.id}
              onClick={() => choose(p)}
            >
              {t(p.label)}
            </button>
          ))}
        </div>
      </fieldset>

      {(["paper", "extra"] as const).map((origin) => {
        const group = MANIPULATIONS.filter((m) => m.origin === origin);
        const control = (m: (typeof MANIPULATIONS)[number]) => (
          <Control
            key={m.id}
            m={m}
            value={controls[m.id]}
            onChange={(v) => {
              setControls({ ...controls, [m.id]: v });
              setPreset(null);
            }}
          />
        );
        // Buttons sit together in one row so the sliders below keep a clean two-column grid.
        return (
          <fieldset className="demo-group" key={origin}>
            <legend>{t(origin === "paper" ? demo.groupPaper : demo.groupExtra)}</legend>
            <div className="demo-switches">
              {group.filter((m) => m.kind !== "range").map(control)}
            </div>
            <div className="demo-controls">
              {group.filter((m) => m.kind === "range").map(control)}
            </div>
          </fieldset>
        );
      })}

      <div className="demo-actions">
        <button
          type="button"
          className="button"
          aria-pressed={source === "different"}
          onClick={() => {
            setSource(source === "different" ? "sample" : "different");
            setPreset(null);
          }}
        >
          {t(demo.different)}
        </button>
        <button
          type="button"
          className="button"
          onClick={() => {
            setControls(NEUTRAL);
            setPreset(null);
          }}
        >
          {t(demo.reset)}
        </button>
        <label className="button file-button">
          {t(demo.ownImage)}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <table className="demo-table">
        <thead>
          <tr>
            <th scope="col">{t(demo.colHash)}</th>
            <th scope="col">{t(demo.colDistance)}</th>
            <th scope="col">{t(demo.colThreshold)}</th>
            <th scope="col">{t(demo.colResult)}</th>
          </tr>
        </thead>
        <tbody>
          {GATE.map(({ id, threshold }) => {
            const row = result?.rows.find((r) => r.id === id);
            return (
              <tr key={id}>
                <th scope="row">{HASH_LABEL[id]}</th>
                <DistanceCell value={row?.distance} />
                <td>≤ {threshold}</td>
                <td>{row ? t(row.passes ? demo.within : demo.outside) : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {hashes && (
        <div className="demo-bits">
          <h4>{t(demo.bitsHeading)}</h4>
          <div className="bit-results">
            <div className="bit-grids">
              {bitGrids(hashes).map(({ id, a, b, note }) => {
                const diff = bitDiff(a, b);
                const count = t(demo.bitsDiffer)
                  .replace("{n}", String(diff.filter(Boolean).length))
                  .replace("{total}", String(diff.length));
                return (
                  <figure key={id} data-hash={id}>
                    <div
                      className="bit-grid"
                      role="img"
                      aria-label={`${HASH_LABEL[id]}, ${count}`}
                    >
                      {diff.map((differs, i) => (
                        <span key={i} className="bit" data-diff={differs ? "" : undefined} />
                      ))}
                    </div>
                    <figcaption aria-hidden="true">
                      <strong>{HASH_LABEL[id]}</strong>
                      <span>{count}</span>
                      {note && <span>{t(note)}</span>}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            <div className="result-panel">
              <div role="status">
                <span className="muted">{t(demo.verdict)}</span>
                <strong
                  key={verdictFlips}
                  className={verdictFlips ? "verdict-fade" : undefined}
                >
                  {result ? t(result.passes ? demo.pass : demo.fail) : "–"}
                </strong>
              </div>
              <p>
                <span className="muted">{t(demo.withinList)}</span>
                <strong>
                  {within.length
                    ? within.map((r) => HASH_LABEL[r.id]).join(", ")
                    : t(demo.none)}
                </strong>
              </p>
              <table className="score-table">
                <caption>{t(demo.rank)}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t(demo.colHash)}</th>
                    <th scope="col">{t(demo.score)}</th>
                    <td aria-hidden="true" />
                  </tr>
                </thead>
                <tbody>
                  {(result?.rows ?? []).map((r) => {
                    const score = r.threshold / (r.threshold + r.distance);
                    return (
                      <tr key={r.id} data-score-row={r.id}>
                        <th scope="row">{HASH_LABEL[r.id]}</th>
                        <td className="score">{score.toFixed(2)}</td>
                        <td aria-hidden="true">
                          <span className="score-bar">
                            <span style={{ transform: `scaleX(${score})` }} />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">{t(demo.total)}</th>
                    <td className="score" data-score-total>
                      {result ? result.rankScore.toFixed(2) : "–"}
                    </td>
                    <td aria-hidden="true" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      <p className="muted">{t(demo.gateRole)}</p>
      <p className="muted">{t(demo.note)}</p>
    </div>
  );
}
