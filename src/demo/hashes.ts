// Browser port of the Gate stage. It follows the Python ImageHash 4.3.2 functions the research
// code calls with default settings (phash, average_hash, colorhash, crop_resistant_hash) and the
// Pillow operations underneath them, so the hashes match the library on the same pixels.
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

interface Gray {
  data: Uint8Array;
  width: number;
  height: number;
}

export type HashId = "pHash" | "aHash" | "hsvHash" | "sHash";

// Thresholds from the paper's Gate rule (CSS 2026, eq. 3). A pair passes if any one holds.
export const GATE: ReadonlyArray<{ id: HashId; threshold: number }> = [
  { id: "pHash", threshold: 17 },
  { id: "aHash", threshold: 8 },
  { id: "hsvHash", threshold: 3 },
  { id: "sHash", threshold: 18 },
];

const at = (a: ArrayLike<number>, i: number): number => a[i] ?? 0;

// Pillow's RGB to L conversion.
function toLuma(p: Pixels): Gray {
  const data = new Uint8Array(p.width * p.height);
  for (let i = 0; i < data.length; i++) {
    const o = i * 4;
    data[i] =
      (at(p.data, o) * 19595 + at(p.data, o + 1) * 38470 + at(p.data, o + 2) * 7471 + 0x8000) >>
      16;
  }
  return { data, width: p.width, height: p.height };
}

function lanczos(x: number): number {
  if (x < -3 || x >= 3) return 0;
  if (x === 0) return 1;
  const a = Math.PI * x;
  const b = a / 3;
  return (Math.sin(a) / a) * (Math.sin(b) / b);
}

const PRECISION = 1 << 22;

// One pass of Pillow's 8-bit Lanczos resampling along a line of `inSize` samples.
function resampleLines(
  src: Uint8Array,
  lines: number,
  inSize: number,
  outSize: number,
  index: (line: number, pos: number, size: number) => number,
): Uint8Array {
  const out = new Uint8Array(lines * outSize);
  const scale = inSize / outSize;
  const filterScale = Math.max(1, scale);
  const support = 3 * filterScale;
  for (let xx = 0; xx < outSize; xx++) {
    const center = (xx + 0.5) * scale;
    const xmin = Math.max(0, Math.trunc(center - support + 0.5));
    const xmax = Math.min(inSize, Math.trunc(center + support + 0.5)) - xmin;
    const weights: number[] = [];
    let total = 0;
    for (let x = 0; x < xmax; x++) {
      const w = lanczos((x + xmin - center + 0.5) / filterScale);
      weights.push(w);
      total += w;
    }
    const fixed = weights.map((w) => {
      const k = total === 0 ? w : w / total;
      return Math.trunc(k < 0 ? k * PRECISION - 0.5 : k * PRECISION + 0.5);
    });
    for (let line = 0; line < lines; line++) {
      let sum = PRECISION / 2;
      for (let x = 0; x < xmax; x++)
        sum += at(src, index(line, x + xmin, inSize)) * at(fixed, x);
      out[index(line, xx, outSize)] = Math.min(255, Math.max(0, Math.floor(sum / PRECISION)));
    }
  }
  return out;
}

// Pillow's Image.resize with LANCZOS: horizontal pass, then vertical pass.
function resize(g: Gray, width: number, height: number): Gray {
  let { data } = g;
  if (width !== g.width) {
    data = resampleLines(
      data,
      g.height,
      g.width,
      width,
      (line, pos, size) => line * size + pos,
    );
  }
  if (height !== g.height) {
    data = resampleLines(data, width, g.height, height, (line, pos) => pos * width + line);
  }
  return { data, width, height };
}

function crop(g: Gray, x0: number, y0: number, x1: number, y1: number): Gray {
  const width = Math.max(1, x1 - x0);
  const height = Math.max(1, y1 - y0);
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++)
      data[y * width + x] = at(g.data, (y + y0) * g.width + x + x0);
  }
  return { data, width, height };
}

function aHashGray(g: Gray) {
  const gray8 = resize(g, 8, 8).data;
  const mean = gray8.reduce((a, b) => a + b, 0) / gray8.length;
  return { gray8, bits: Uint8Array.from(gray8, (v) => (v > mean ? 1 : 0)) };
}

function dct(v: ArrayLike<number>): number[] {
  const n = v.length;
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += at(v, i) * Math.cos((Math.PI * (i + 0.5) * k) / n);
    out.push(s);
  }
  return out;
}

const PHASH_SIZE = 32;

function pHashPixels(px: Uint8Array): Uint8Array {
  const size = PHASH_SIZE;
  // DCT down each column, then along each row; keep the 8×8 lowest frequencies.
  const columns: number[][] = [];
  for (let x = 0; x < size; x++) {
    columns.push(dct(Array.from({ length: size }, (_, y) => at(px, y * size + x))));
  }
  const low: number[] = [];
  for (let y = 0; y < 8; y++) {
    const row = dct(columns.map((column) => at(column, y)));
    for (let x = 0; x < 8; x++) low.push(at(row, x));
  }
  const sorted = [...low].sort((a, b) => a - b);
  const median = (at(sorted, 31) + at(sorted, 32)) / 2;
  return Uint8Array.from(low, (v) => (v > median ? 1 : 0));
}

function dHashGray(g: Gray): Uint8Array {
  const px = resize(g, 9, 8).data;
  const bits = new Uint8Array(64);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++)
      bits[y * 8 + x] = at(px, y * 9 + x + 1) > at(px, y * 9 + x) ? 1 : 0;
  }
  return bits;
}

// Pillow's RGB to HSV conversion, which works in single precision. Returns [hue, saturation].
function hueSaturation(r: number, g: number, b: number): [number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return [0, 0];
  const f = Math.fround;
  const range = f(max - min);
  const s = f(range / max);
  const rc = f((max - r) / range);
  const gc = f((max - g) / range);
  const bc = f((max - b) / range);
  const h = r === max ? f(bc - gc) : g === max ? f(2 + rc - bc) : f(4 + gc - rc);
  const hue = f((h / 6 + 1) % 1);
  return [Math.min(255, Math.trunc(hue * 255)), Math.min(255, Math.trunc(s * 255))];
}

// Class of each pixel, which is also its index among the 14 values: 0 black, 1 gray, 2-7 faint
// hue bins, 8-13 bright hue bins. HSV_UNCOUNTED is a coloured pixel with saturation exactly 170,
// which the hash counts as coloured but puts in no bin.
export const HSV_UNCOUNTED = 14;

function hsvClasses(p: Pixels) {
  const luma = toLuma(p).data;
  const classes = new Uint8Array(luma.length);
  for (let i = 0; i < luma.length; i++) {
    if (at(luma, i) < 32) continue;
    const o = i * 4;
    const [h, s] = hueSaturation(at(p.data, o), at(p.data, o + 1), at(p.data, o + 2));
    if (s < 85) {
      classes[i] = 1;
      continue;
    }
    const bin = Math.min(5, Math.floor(h / 42.5));
    classes[i] = s < 170 ? 2 + bin : s > 170 ? 8 + bin : HSV_UNCOUNTED;
  }
  const counts = new Array<number>(HSV_UNCOUNTED + 1).fill(0);
  for (const c of classes) counts[c] = at(counts, c) + 1;
  const colors = counts.slice(2).reduce((a, b) => a + b, 0);
  const total = luma.length;
  const c = Math.max(1, colors);
  const values = counts.slice(0, HSV_UNCOUNTED).map((n, i) => {
    const v = i < 2 ? Math.trunc((n / total) * 8) : Math.trunc((n * 8) / c);
    return Math.min(7, v);
  });
  return { classes, values };
}

// ImageHash writes each value as three flags: v ≥ 4, v ≥ 2, v odd.
const encodeValues = (values: number[]) =>
  Uint8Array.from(values.flatMap((v) => [v >= 4 ? 1 : 0, v >= 2 ? 1 : 0, v % 2]));

export function hsvHash(p: Pixels): Uint8Array {
  return encodeValues(hsvClasses(p).values);
}

const SEGMENT_SIZE = 300;
const MIN_SEGMENT = 500;
// Pillow's GaussianBlur(radius 2) is three box blurs of radius 1.375, in 8.24 fixed point.
const BOX_INNER = 4473924;
const BOX_OUTER = 1677722;

function boxBlurRows(src: Uint8Array, width: number, height: number): Uint8Array {
  const out = new Uint8Array(src.length);
  const last = width - 1;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const px = (x: number) => at(src, row + Math.min(last, Math.max(0, x)));
    for (let x = 0; x < width; x++) {
      const bulk =
        (px(x - 1) + px(x) + px(x + 1)) * BOX_INNER + (px(x - 2) + px(x + 2)) * BOX_OUTER;
      out[row + x] = Math.floor((bulk + (1 << 23)) / (1 << 24));
    }
  }
  return out;
}

function transpose(src: Uint8Array, width: number, height: number): Uint8Array {
  const out = new Uint8Array(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) out[x * height + y] = at(src, y * width + x);
  }
  return out;
}

function gaussianBlur(g: Gray): Gray {
  let data = g.data;
  for (let i = 0; i < 3; i++) data = boxBlurRows(data, g.width, g.height);
  data = transpose(data, g.width, g.height);
  for (let i = 0; i < 3; i++) data = boxBlurRows(data, g.height, g.width);
  return { ...g, data: transpose(data, g.height, g.width) };
}

function median3(g: Gray): Gray {
  const { width, height } = g;
  const out = new Uint8Array(g.data.length);
  const window = new Uint8Array(9);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(height - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const xx = Math.min(width - 1, Math.max(0, x + dx));
          window[n++] = at(g.data, yy * width + xx);
        }
      }
      out[y * width + x] = at(window.sort(), 4);
    }
  }
  return { ...g, data: out };
}

interface Box {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
}

// ImageHash's segmentation: 4-connected regions of bright pixels, then of dark pixels,
// keeping those larger than MIN_SEGMENT. Like the library, the dark pass stops once its
// counter (which starts at the 4 × size border cells) reaches the pixel count.
function findSegments(pixels: Uint8Array, size: number): Box[] {
  const total = size * size;
  const unassigned = new Uint8Array(total).fill(1);
  const boxes: Box[] = [];
  let counted = 4 * size;

  const grow = (start: number, bright: boolean) => {
    const box: Box = { minRow: size, maxRow: -1, minCol: size, maxCol: -1 };
    const stack = [start];
    unassigned[start] = 0;
    let count = 0;
    while (stack.length > 0) {
      const i = stack.pop() ?? 0;
      count++;
      const row = Math.floor(i / size);
      const col = i - row * size;
      box.minRow = Math.min(box.minRow, row);
      box.maxRow = Math.max(box.maxRow, row);
      box.minCol = Math.min(box.minCol, col);
      box.maxCol = Math.max(box.maxCol, col);
      const neighbours = [
        row > 0 ? i - size : -1,
        row < size - 1 ? i + size : -1,
        col > 0 ? i - 1 : -1,
        col < size - 1 ? i + 1 : -1,
      ];
      for (const n of neighbours) {
        if (n >= 0 && at(unassigned, n) === 1 && at(pixels, n) > 128 === bright) {
          unassigned[n] = 0;
          stack.push(n);
        }
      }
    }
    if (count > 1) counted += count;
    if (count > MIN_SEGMENT) boxes.push(box);
  };

  for (const bright of [true, false]) {
    for (let i = 0; i < total; i++) {
      if (!bright && counted >= total) break;
      if (at(unassigned, i) === 1 && at(pixels, i) > 128 === bright) grow(i, bright);
    }
  }
  return boxes;
}

// Python's round(): halves go to the even neighbour.
function roundHalfEven(v: number): number {
  const floor = Math.floor(v);
  const diff = v - floor;
  if (diff < 0.5) return floor;
  if (diff > 0.5) return floor + 1;
  return floor % 2 === 0 ? floor : floor + 1;
}

export interface Segment {
  // Bounding box in image pixels, x1 and y1 exclusive.
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  hash: Uint8Array;
}

// One dHash per segment, as ImageHash's crop_resistant_hash does.
function segments(p: Pixels): Segment[] {
  const gray = toLuma(p);
  const prepared = median3(gaussianBlur(resize(gray, SEGMENT_SIZE, SEGMENT_SIZE)));
  const boxes = findSegments(prepared.data, SEGMENT_SIZE);
  if (boxes.length === 0) {
    boxes.push({ minRow: 0, maxRow: SEGMENT_SIZE - 1, minCol: 0, maxCol: SEGMENT_SIZE - 1 });
  }
  const scaleX = p.width / SEGMENT_SIZE;
  const scaleY = p.height / SEGMENT_SIZE;
  return boxes.map((box) => {
    const x0 = roundHalfEven(box.minCol * scaleX);
    const y0 = roundHalfEven(box.minRow * scaleY);
    const x1 = Math.min(p.width, roundHalfEven((box.maxCol + 1) * scaleX));
    const y1 = Math.min(p.height, roundHalfEven((box.maxRow + 1) * scaleY));
    return { x0, y0, x1, y1, hash: dHashGray(crop(gray, x0, y0, x1, y1)) };
  });
}

export const sHash = (p: Pixels): Uint8Array[] => segments(p).map((s) => s.hash);

export const aHash = (p: Pixels): Uint8Array => aHashGray(toLuma(p)).bits;
export const pHash = (p: Pixels): Uint8Array =>
  pHashPixels(resize(toLuma(p), PHASH_SIZE, PHASH_SIZE).data);
export const dHash = (p: Pixels): Uint8Array => dHashGray(toLuma(p));

export function hamming(a: Uint8Array, b: Uint8Array): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

// The pair of segment hashes, one from each image, with the fewest differing bits.
export function closestSegments(a: Uint8Array[], b: Uint8Array[]) {
  let best: { left: Uint8Array; right: Uint8Array; distance: number } | null = null;
  for (const left of a) {
    for (const right of b) {
      const distance = hamming(left, right);
      if (!best || distance < best.distance) best = { left, right, distance };
    }
  }
  return best;
}

// The research code's sHash distance: the closest pair of segment hashes.
export const segmentDistance = (a: Uint8Array[], b: Uint8Array[]): number =>
  closestSegments(a, b)?.distance ?? Infinity;

export const withinThreshold = (distance: number, threshold: number) => distance <= threshold;

export interface Hashes {
  pHash: Uint8Array;
  aHash: Uint8Array;
  hsvHash: Uint8Array;
  sHash: Uint8Array[];
}

export const computeHashes = (p: Pixels): Hashes => inspect(p).hashes;

export interface Inspection {
  hashes: Hashes;
  gray8: Uint8Array;
  aBits: Uint8Array;
  gray32: Uint8Array;
  hsvClass: Uint8Array;
  hsvValues: number[];
  segments: Segment[];
}

// Every hash plus the intermediate steps it went through, computed once.
export function inspect(p: Pixels): Inspection {
  const gray = toLuma(p);
  const { gray8, bits: aBits } = aHashGray(gray);
  const gray32 = resize(gray, PHASH_SIZE, PHASH_SIZE).data;
  const { classes: hsvClass, values: hsvValues } = hsvClasses(p);
  const segs = segments(p);
  return {
    hashes: {
      pHash: pHashPixels(gray32),
      aHash: aBits,
      hsvHash: encodeValues(hsvValues),
      sHash: segs.map((s) => s.hash),
    },
    gray8,
    aBits,
    gray32,
    hsvClass,
    hsvValues,
    segments: segs,
  };
}

// Indices of the closest segment pair, one segment from each image, or null if either has none.
export function closestIndices(a: Segment[], b: Segment[]) {
  const best = closestSegments(
    a.map((s) => s.hash),
    b.map((s) => s.hash),
  );
  return (
    best && {
      left: a.findIndex((s) => s.hash === best.left),
      right: b.findIndex((s) => s.hash === best.right),
    }
  );
}

const DISTANCE: Record<HashId, (a: Hashes, b: Hashes) => number> = {
  pHash: (a, b) => hamming(a.pHash, b.pHash),
  aHash: (a, b) => hamming(a.aHash, b.aHash),
  hsvHash: (a, b) => hamming(a.hsvHash, b.hsvHash),
  sHash: (a, b) => segmentDistance(a.sHash, b.sHash),
};

export function evaluateGate(original: Hashes, copy: Hashes) {
  const rows = GATE.map(({ id, threshold }) => {
    const distance = DISTANCE[id](original, copy);
    return { id, distance, threshold, passes: withinThreshold(distance, threshold) };
  });
  return {
    rows,
    // Gate: any one hash within its threshold.
    passes: rows.some((row) => row.passes),
    // Rank score from the paper (eq. 4): the sum of T / (T + d) over the four hashes.
    rankScore: rows.reduce(
      (sum, row) => sum + row.threshold / (row.threshold + row.distance),
      0,
    ),
  };
}
