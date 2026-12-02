// One entry per bit of a hash: true where the original and the copy disagree.
export function bitDiff(a: Uint8Array, b: Uint8Array): boolean[] {
  return Array.from(a, (bit, i) => bit !== b[i]);
}
