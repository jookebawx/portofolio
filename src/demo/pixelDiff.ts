// A demo illustration, not from the paper: how far apart two images are pixel by pixel.
export const CHANGED_ABOVE = 24;

// Per pixel, the mean of the absolute R, G and B differences (0 to 255), and the share of
// pixels whose difference exceeds CHANGED_ABOVE.
export function pixelDifference(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  const n = Math.min(a.length, b.length) / 4;
  const diff = new Uint8Array(n);
  let changed = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const d =
      (Math.abs((a[o] ?? 0) - (b[o] ?? 0)) +
        Math.abs((a[o + 1] ?? 0) - (b[o + 1] ?? 0)) +
        Math.abs((a[o + 2] ?? 0) - (b[o + 2] ?? 0))) /
      3;
    diff[i] = Math.round(d);
    if (d > CHANGED_ABOVE) changed++;
  }
  return { diff, share: n ? changed / n : 0 };
}
