import type { Localized } from "../content/i18n";
import { demo } from "../content/site";

// The demo's manipulations. The paper's synthetic query generator draws these at random; the demo
// exposes each as a control. The controls, Reset and the neutral state are all derived from this
// table. Toggles hold 0 or 1 and the rotate choice holds degrees, so every setting is a number.
interface Base {
  id: string;
  label: Localized;
  origin: "paper" | "extra";
  neutral: number;
  initial: number;
}
interface Range extends Base {
  kind: "range";
  min: number;
  max: number;
  step: number;
  unit: string;
}
interface Toggle extends Base {
  kind: "toggle";
}
interface Choice extends Base {
  kind: "choice";
  choices: readonly number[];
  unit: string;
}
export type Manipulation = Range | Toggle | Choice;

export const MANIPULATIONS = [
  { id: "flipH", label: demo.flipH, origin: "paper", kind: "toggle", neutral: 0, initial: 0 },
  { id: "flipV", label: demo.flipV, origin: "paper", kind: "toggle", neutral: 0, initial: 0 },
  {
    id: "rotate",
    label: demo.rotate,
    origin: "paper",
    kind: "choice",
    choices: [0, 90, 180, 270],
    unit: "°",
    neutral: 0,
    initial: 0,
  },
  {
    id: "crop",
    label: demo.crop,
    origin: "paper",
    kind: "range",
    min: 0,
    max: 40,
    step: 1,
    unit: "%",
    neutral: 0,
    initial: 10,
  },
  {
    id: "shrink",
    label: demo.shrink,
    origin: "paper",
    kind: "range",
    min: 55,
    max: 100,
    step: 1,
    unit: "%",
    neutral: 100,
    initial: 100,
  },
  {
    id: "border",
    label: demo.border,
    origin: "paper",
    kind: "range",
    min: 0,
    max: 12,
    step: 1,
    unit: "%",
    neutral: 0,
    initial: 0,
  },
  {
    id: "downscale",
    label: demo.downscale,
    origin: "paper",
    kind: "range",
    min: 10,
    max: 100,
    step: 1,
    unit: "%",
    neutral: 100,
    initial: 60,
  },
  {
    id: "pixelation",
    label: demo.pixelation,
    origin: "paper",
    kind: "range",
    min: 1,
    max: 18,
    step: 1,
    unit: "×",
    neutral: 1,
    initial: 1,
  },
  {
    id: "overlay",
    label: demo.overlay,
    origin: "paper",
    kind: "toggle",
    neutral: 0,
    initial: 0,
  },
  {
    id: "brightness",
    label: demo.brightness,
    origin: "paper",
    kind: "range",
    min: 45,
    max: 170,
    step: 1,
    unit: "%",
    neutral: 100,
    initial: 110,
  },
  {
    id: "contrast",
    label: demo.contrast,
    origin: "paper",
    kind: "range",
    min: 45,
    max: 190,
    step: 1,
    unit: "%",
    neutral: 100,
    initial: 100,
  },
  {
    id: "saturation",
    label: demo.saturation,
    origin: "paper",
    kind: "range",
    min: 0,
    max: 200,
    step: 1,
    unit: "%",
    neutral: 100,
    initial: 100,
  },
  {
    id: "tilt",
    label: demo.tilt,
    origin: "extra",
    kind: "range",
    min: -30,
    max: 30,
    step: 1,
    unit: "°",
    neutral: 0,
    initial: 0,
  },
  {
    id: "hue",
    label: demo.hue,
    origin: "extra",
    kind: "range",
    min: -90,
    max: 90,
    step: 1,
    unit: "°",
    neutral: 0,
    initial: 0,
  },
] as const satisfies readonly Manipulation[];

export type ManipulationId = (typeof MANIPULATIONS)[number]["id"];
export type Settings = Record<ManipulationId, number>;

const toSettings = (pick: (m: Manipulation) => number) =>
  Object.fromEntries(MANIPULATIONS.map((m) => [m.id, pick(m)])) as Settings;
export const NEUTRAL: Settings = toSettings((m) => m.neutral);
export const INITIAL: Settings = toSettings((m) => m.initial);

// One-click examples, one per generator family in the paper. Unlisted controls stay neutral;
// `different` also swaps the source to the unrelated picture.
export interface Preset {
  id: string;
  label: Localized;
  settings: Partial<Settings>;
  different?: boolean;
}
export const PRESETS: readonly Preset[] = [
  { id: "exact", label: demo.presetExact, settings: {} },
  { id: "flip", label: demo.presetFlip, settings: { flipH: 1 } },
  { id: "rotate", label: demo.presetRotate, settings: { rotate: 90 } },
  { id: "crop", label: demo.presetCrop, settings: { crop: 20 } },
  { id: "shrink", label: demo.presetShrink, settings: { shrink: 70 } },
  { id: "border", label: demo.presetBorder, settings: { border: 8 } },
  { id: "overlay", label: demo.presetOverlay, settings: { overlay: 1 } },
  { id: "pixelate", label: demo.presetPixelate, settings: { pixelation: 10 } },
  { id: "colour", label: demo.presetColour, settings: { saturation: 0 } },
  { id: "unrelated", label: demo.presetUnrelated, settings: {}, different: true },
];
export const presetSettings = (p: Preset): Settings => ({ ...NEUTRAL, ...p.settings });

export interface ColourFactors {
  saturation: number;
  contrast: number;
  brightness: number;
  /** Degrees. */
  hue: number;
}

const luminance = (r: number, g: number, b: number) => (r * 299 + g * 587 + b * 114) / 1000;

// Colour maths over RGBA bytes, in place, in the generator's order. A factor of 1 (hue 0) skips
// its pass, so neutral settings leave every byte untouched. Each pass rounds, as the generator does.
export function adjustColour(d: Uint8ClampedArray, c: ColourFactors): void {
  if (c.saturation !== 1) {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] ?? 0;
      const g = d[i + 1] ?? 0;
      const b = d[i + 2] ?? 0;
      const gray = luminance(r, g, b);
      d[i] = gray + (r - gray) * c.saturation;
      d[i + 1] = gray + (g - gray) * c.saturation;
      d[i + 2] = gray + (b - gray) * c.saturation;
    }
  }
  if (c.contrast !== 1) {
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) {
      sum += luminance(d[i] ?? 0, d[i + 1] ?? 0, d[i + 2] ?? 0);
    }
    const mean = Math.round(sum / (d.length / 4));
    for (let i = 0; i < d.length; i += 4) {
      for (let k = 0; k < 3; k++) d[i + k] = mean + ((d[i + k] ?? 0) - mean) * c.contrast;
    }
  }
  if (c.brightness !== 1) {
    for (let i = 0; i < d.length; i += 4) {
      for (let k = 0; k < 3; k++) d[i + k] = (d[i + k] ?? 0) * c.brightness;
    }
  }
  if (c.hue !== 0) {
    const a = (c.hue * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    // Rotation about the grey axis in RGB space.
    const m = [
      0.213 + cos * 0.787 - sin * 0.213,
      0.715 - cos * 0.715 - sin * 0.715,
      0.072 - cos * 0.072 + sin * 0.928,
      0.213 - cos * 0.213 + sin * 0.143,
      0.715 + cos * 0.285 + sin * 0.14,
      0.072 - cos * 0.072 - sin * 0.283,
      0.213 - cos * 0.213 - sin * 0.787,
      0.715 - cos * 0.715 + sin * 0.715,
      0.072 + cos * 0.928 + sin * 0.072,
    ] as const;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] ?? 0;
      const g = d[i + 1] ?? 0;
      const b = d[i + 2] ?? 0;
      d[i] = m[0] * r + m[1] * g + m[2] * b;
      d[i + 1] = m[3] * r + m[4] * g + m[5] * b;
      d[i + 2] = m[6] * r + m[7] * g + m[8] * b;
    }
  }
}

const GREY = "#808080";

function blank(size: number, fill?: string): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas is not available");
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
  }
  return [canvas, ctx];
}

// Applies the settings to `source` on a size x size canvas. Fixed order: flips, quarter turn,
// tilt, crop, shrink, border, downscale, pixelation, colour (saturation, contrast, brightness,
// hue), overlay. A step whose control is neutral is skipped, so all-neutral settings return the
// source pixels exactly.
export function applyManipulations(
  source: CanvasImageSource,
  settings: Settings,
  size: number,
): HTMLCanvasElement {
  const s = settings;
  const step = (fill: string | undefined, draw: (ctx: CanvasRenderingContext2D) => void) => {
    const [next, ctx] = blank(size, fill);
    draw(ctx);
    cur = next;
  };
  let cur = blank(size)[0];
  cur.getContext("2d")?.drawImage(source, 0, 0, size, size);

  if (s.flipH)
    step(undefined, (c) => (c.setTransform(-1, 0, 0, 1, size, 0), c.drawImage(cur, 0, 0)));
  if (s.flipV)
    step(undefined, (c) => (c.setTransform(1, 0, 0, -1, 0, size), c.drawImage(cur, 0, 0)));
  // Integer matrices keep quarter turns lossless.
  const quarter: Record<number, [number, number, number, number, number, number]> = {
    90: [0, 1, -1, 0, size, 0],
    180: [-1, 0, 0, -1, size, size],
    270: [0, -1, 1, 0, 0, size],
  };
  const turn = quarter[s.rotate];
  if (turn) step(undefined, (c) => (c.setTransform(...turn), c.drawImage(cur, 0, 0)));
  if (s.tilt !== 0) {
    step(GREY, (c) => {
      c.translate(size / 2, size / 2);
      c.rotate((s.tilt * Math.PI) / 180);
      c.drawImage(cur, -size / 2, -size / 2);
    });
  }
  if (s.crop > 0) {
    const m = (s.crop / 100) * size;
    step(undefined, (c) =>
      c.drawImage(cur, m, m, size - 2 * m, size - 2 * m, 0, 0, size, size),
    );
  }
  if (s.shrink < 100) {
    const k = (s.shrink / 100) * size;
    step(GREY, (c) => c.drawImage(cur, (size - k) / 2, (size - k) / 2, k, k));
  }
  if (s.border > 0) {
    const b = Math.round((s.border / 100) * size);
    const [padded, pc] = blank(size + 2 * b, GREY);
    pc.drawImage(cur, b, b);
    step(undefined, (c) => c.drawImage(padded, 0, 0, size, size));
  }
  if (s.downscale < 100) {
    const small = Math.max(4, Math.round((size * s.downscale) / 100));
    const [tiny, tc] = blank(small);
    tc.drawImage(cur, 0, 0, small, small);
    step(undefined, (c) => c.drawImage(tiny, 0, 0, size, size));
  }
  if (s.pixelation > 1) {
    const small = Math.max(1, Math.round(size / s.pixelation));
    const [tiny, tc] = blank(small);
    tc.imageSmoothingEnabled = false;
    tc.drawImage(cur, 0, 0, small, small);
    step(undefined, (c) => {
      c.imageSmoothingEnabled = false;
      c.drawImage(tiny, 0, 0, size, size);
    });
  }
  const colour: ColourFactors = {
    saturation: s.saturation / 100,
    contrast: s.contrast / 100,
    brightness: s.brightness / 100,
    hue: s.hue,
  };
  if (
    colour.saturation !== 1 ||
    colour.contrast !== 1 ||
    colour.brightness !== 1 ||
    colour.hue !== 0
  ) {
    const ctx = cur.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      const img = ctx.getImageData(0, 0, size, size);
      adjustColour(img.data, colour);
      ctx.putImageData(img, 0, 0);
    }
  }
  if (s.overlay) {
    const c = cur.getContext("2d");
    if (c) {
      const u = size / 128;
      c.font = `700 ${Math.round(24 * u)}px Helvetica, Arial, sans-serif`;
      c.textBaseline = "top";
      c.fillStyle = "#ffffff";
      c.fillText("COPY", 8 * u, 8 * u);
      c.lineWidth = 3 * u;
      c.strokeStyle = "#000000";
      c.strokeRect(70 * u, 60 * u, 40 * u, 40 * u);
      c.lineWidth = 2 * u;
      c.strokeStyle = "#ff0000";
      c.beginPath();
      c.moveTo(10 * u, 118 * u);
      c.lineTo(118 * u, 76 * u);
      c.stroke();
    }
  }
  return cur;
}
