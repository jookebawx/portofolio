import { describe, expect, it } from "vitest";
import {
  adjustColour,
  INITIAL,
  MANIPULATIONS,
  NEUTRAL,
  PRESETS,
  presetSettings,
} from "./manipulate";

const ONE = { saturation: 1, contrast: 1, brightness: 1, hue: 0 };
const pixels = () =>
  new Uint8ClampedArray([200, 100, 50, 255, 10, 220, 90, 255, 0, 0, 255, 255]);

describe("adjustColour", () => {
  it("leaves pixels unchanged at neutral settings", () => {
    const d = pixels();
    adjustColour(d, ONE);
    expect(d).toEqual(pixels());
  });

  it("turns every pixel to its luminance at saturation 0", () => {
    const d = pixels();
    adjustColour(d, { ...ONE, saturation: 0 });
    // (200*299 + 100*587 + 50*114) / 1000 = 124.2
    expect([d[0], d[1], d[2]]).toEqual([124, 124, 124]);
    expect(d[3]).toBe(255);
  });

  it("scales by the brightness factor and clamps at 255", () => {
    const d = pixels();
    adjustColour(d, { ...ONE, brightness: 1.5 });
    expect([d[0], d[1], d[2]]).toEqual([255, 150, 75]);
  });

  it("is the identity at contrast 1 and stretches around the mean at 2", () => {
    const flat = new Uint8ClampedArray([100, 100, 100, 255, 140, 140, 140, 255]);
    adjustColour(flat, { ...ONE, contrast: 2 });
    expect([flat[0], flat[4]]).toEqual([80, 160]);
  });
});

describe("table", () => {
  const ids = MANIPULATIONS.map((m) => m.id).sort();
  it("NEUTRAL and INITIAL cover exactly the table ids", () => {
    expect(Object.keys(NEUTRAL).sort()).toEqual(ids);
    expect(Object.keys(INITIAL).sort()).toEqual(ids);
  });
  it("labels exist in both languages", () => {
    for (const m of MANIPULATIONS) {
      expect(m.label.en.length).toBeGreaterThan(0);
      expect(m.label.ja.length).toBeGreaterThan(0);
    }
  });
});

describe("presets", () => {
  it("only set known controls to values inside their range", () => {
    for (const p of PRESETS) {
      for (const [id, value] of Object.entries(p.settings)) {
        const m = MANIPULATIONS.find((x) => x.id === id);
        expect(m, `${p.id}: unknown control ${id}`).toBeDefined();
        if (m?.kind === "range") {
          expect(value).toBeGreaterThanOrEqual(m.min);
          expect(value).toBeLessThanOrEqual(m.max);
        } else if (m?.kind === "choice") {
          expect(m.choices).toContain(value);
        } else {
          expect([0, 1]).toContain(value);
        }
      }
    }
  });
  it("applies the exact preset as the neutral settings", () => {
    const exact = PRESETS.find((p) => p.id === "exact");
    expect(exact && presetSettings(exact)).toEqual(NEUTRAL);
  });
});
