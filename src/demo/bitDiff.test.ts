import { describe, expect, it } from "vitest";
import { hamming } from "./hashes";
import { bitDiff } from "./bitDiff";

describe("bitDiff", () => {
  it("flags exactly the bits that differ, and their count is the Hamming distance", () => {
    const a = Uint8Array.from({ length: 64 }, (_, i) => i % 2);
    const b = Uint8Array.from(a);
    b[0] = 1;
    b[63] = 0;
    b[11] = 1; // already 1, so no difference
    const diff = bitDiff(a, b);
    expect(diff).toHaveLength(64);
    expect(diff.flatMap((d, i) => (d ? [i] : []))).toEqual([0, 63]);
    expect(diff.filter(Boolean)).toHaveLength(hamming(a, b));
  });
});
