import { describe, expect, it } from "vitest";
import { pixelDifference } from "./pixelDiff";

const rgba = (...px: number[][]) => new Uint8ClampedArray(px.flatMap((p) => [...p, 255]));

describe("pixelDifference", () => {
  it("is all zeros and 0% for identical images", () => {
    const a = rgba([10, 20, 30], [200, 100, 0]);
    const r = pixelDifference(a, a);
    expect([...r.diff]).toEqual([0, 0]);
    expect(r.share).toBe(0);
  });

  it("averages the absolute channel differences and counts those above 24", () => {
    const a = rgba([0, 0, 0], [0, 0, 0]);
    const b = rgba([30, 60, 90], [24, 24, 24]);
    const r = pixelDifference(a, b);
    expect([...r.diff]).toEqual([60, 24]);
    expect(r.share).toBe(0.5);
  });
});
