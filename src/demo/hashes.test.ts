import { describe, expect, it } from "vitest";
import {
  aHash,
  closestSegments,
  computeHashes,
  dHash,
  evaluateGate,
  GATE,
  hamming,
  HSV_UNCOUNTED,
  hsvHash,
  inspect,
  closestIndices,
  pHash,
  segmentDistance,
  sHash,
  withinThreshold,
  type Pixels,
} from "./hashes";

type Rgb = [number, number, number];

function image(width: number, height: number, fn: (x: number, y: number) => Rgb): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set([...fn(x, y), 255], (y * width + x) * 4);
    }
  }
  return { data, width, height };
}

// The same integer formulas as the Python script that produced the reference values below.
function basePixel(x: number, y: number): Rgb {
  let rgb: Rgb = [((x * 2 + y) % 97) + 10, ((x + y * 3) % 61) + 20, ((x * 5 + y * 7) % 83) + 5];
  if (x >= 30 && x < 110 && y >= 20 && y < 90) rgb = [230, 200 - (x % 40), 60 + (y % 50)];
  if ((x - 170) ** 2 + (y - 110) ** 2 < 45 ** 2) rgb = [250 - (y % 30), 240, 200 + (x % 40)];
  if (y >= 120 && y < 150 && x < 100) rgb = [150, 110 + (x % 20), 90];
  return rgb;
}

const base = image(240, 180, basePixel);
// A crop of the base image, 10% brighter.
const copy = image(
  200,
  150,
  (x, y) =>
    basePixel(x + 20, y + 15).map((v) => Math.min(255, Math.floor((v * 11) / 10))) as Rgb,
);
const unrelated = image(240, 180, (x, y) =>
  (Math.floor(x / 24) + Math.floor(y / 18)) % 2
    ? [250 - (x % 16), 20 + (y % 9), 20]
    : [10 + (y % 12), 10, 40 + (x % 30)],
);

// Output of Python ImageHash 4.3.2 with Pillow 12.3.0 on the three images above:
// average_hash, phash, colorhash, dhash and crop_resistant_hash with default settings.
const REFERENCE = {
  base: {
    pixels: base,
    aHash: "0070707e0eeee600",
    pHash: "964868bd39f62939",
    hsvHash: "01400008000",
    dHash: "c5c7c4ccd8584c25",
    sHash: ["8c8c8c8c8c8c8c8c", "f0ccaa4c4caaccf0", "c5c7c4ccd8584c25"],
  },
  copy: {
    pixels: copy,
    aHash: "60f0f0e60f0fe706",
    pHash: "b6486cbb14f6083f",
    hsvHash: "02600008000",
    dHash: "84a5a48c5a5a4c8c",
    sHash: ["8c8c8c8c8c8c8c8c", "f0c88a8cccaaccf0", "a5a5a5a5a5a5a5a5", "84a5a48c5a5a4c8c"],
  },
  unrelated: {
    pixels: unrelated,
    aHash: "69b6fe69b67f6d96",
    pHash: "a228ff28bf08ff08",
    hsvHash: "30000038000",
    dHash: "a55242a55aa5a55a",
    sHash: ["a55242a55aa5a55a"],
  },
} as const;

// ImageHash prints a hash as hex, most significant bit first.
function hex(bits: Uint8Array): string {
  return BigInt(`0b${bits.join("")}`)
    .toString(16)
    .padStart(Math.ceil(bits.length / 4), "0");
}

describe("agreement with Python ImageHash", () => {
  for (const [name, ref] of Object.entries(REFERENCE)) {
    it(`reproduces every hash of the ${name} image`, () => {
      expect(hex(aHash(ref.pixels))).toBe(ref.aHash);
      expect(hex(pHash(ref.pixels))).toBe(ref.pHash);
      expect(hex(hsvHash(ref.pixels))).toBe(ref.hsvHash);
      expect(hex(dHash(ref.pixels))).toBe(ref.dHash);
      expect(sHash(ref.pixels).map(hex)).toEqual(ref.sHash);
    });
  }
});

describe("distances", () => {
  it("counts differing bits", () => {
    expect(hamming(Uint8Array.of(1, 0, 1, 1), Uint8Array.of(1, 1, 1, 0))).toBe(2);
    expect(hamming(Uint8Array.of(0, 1), Uint8Array.of(0, 1))).toBe(0);
  });

  it("takes the closest pair of segments for sHash", () => {
    const a = [Uint8Array.of(1, 1, 1, 1), Uint8Array.of(0, 0, 0, 0)];
    const b = [Uint8Array.of(1, 0, 0, 0), Uint8Array.of(1, 1, 1, 0)];
    expect(segmentDistance(a, b)).toBe(1);
    expect(closestSegments(a, b)).toEqual({ left: a[0], right: b[1], distance: 1 });
    expect(closestSegments([], b)).toBeNull();
  });
});

describe("Gate", () => {
  it("uses the thresholds from the paper", () => {
    expect(Object.fromEntries(GATE.map((g) => [g.id, g.threshold]))).toEqual({
      pHash: 17,
      aHash: 8,
      hsvHash: 3,
      sHash: 18,
    });
  });

  it("treats a distance equal to the threshold as within it", () => {
    expect(withinThreshold(17, 17)).toBe(true);
    expect(withinThreshold(18, 17)).toBe(false);
  });

  it("passes identical images on every hash with distance 0", () => {
    const result = evaluateGate(computeHashes(base), computeHashes(base));
    expect(result.rows.map((row) => row.distance)).toEqual([0, 0, 0, 0]);
    expect(result.passes).toBe(true);
    expect(result.rankScore).toBe(4);
  });

  it("keeps a cropped, brightened copy that only some hashes still recognise", () => {
    const result = evaluateGate(computeHashes(base), computeHashes(copy));
    const within = result.rows.filter((row) => row.passes).map((row) => row.id);
    expect(within).toContain("sHash");
    expect(within).not.toContain("aHash");
    expect(result.passes).toBe(true);
  });

  it("removes an unrelated image", () => {
    const result = evaluateGate(computeHashes(base), computeHashes(unrelated));
    expect(result.rows.every((row) => !row.passes)).toBe(true);
    expect(result.passes).toBe(false);
  });
});

describe("inspect", () => {
  const view = inspect(base);

  it("agrees with the hash functions", () => {
    expect([...view.aBits]).toEqual([...aHash(base)]);
    expect([...view.hashes.pHash]).toEqual([...pHash(base)]);
    expect(view.gray8).toHaveLength(64);
    expect(view.gray32).toHaveLength(1024);
  });

  it("re-encodes hsvValues to hsvHash", () => {
    const bits = view.hsvValues.flatMap((v) => [v >= 4 ? 1 : 0, v >= 2 ? 1 : 0, v % 2]);
    expect(view.hsvValues).toHaveLength(14);
    expect(bits).toEqual([...hsvHash(base)]);
  });

  it("lists segments in the order sHash returns their hashes", () => {
    expect(view.segments.map((s) => [...s.hash])).toEqual(sHash(base).map((h) => [...h]));
    for (const s of view.segments) {
      expect(s.x1).toBeGreaterThan(s.x0);
      expect(s.y1).toBeLessThanOrEqual(base.height);
    }
    const copy = inspect(image(240, 180, (x, y) => basePixel(x, y)));
    const pair = closestIndices(view.segments, copy.segments);
    expect(pair).not.toBeNull();
  });

  it("marks a pixel with saturation exactly 170 as uncounted", () => {
    // One row of pixels with growing saturation; some pixel lands on exactly 170.
    const row = image(200, 1, (x) => [200, 100, x]);
    const classes = new Set(inspect(row).hsvClass);
    expect(classes.has(HSV_UNCOUNTED)).toBe(true);
  });
});
