import { describe, expect, it } from "vitest";
import { lookup, nftView, register, SEED_RECORDS, seedRegistry, sha256Hex } from "./resolver";

const bytes = (text: string) => new TextEncoder().encode(text);
const empty = new Map();

describe("resolver", () => {
  it("hashes with SHA-256", async () => {
    expect(await sha256Hex(bytes("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("returns a registered record on lookup", async () => {
    const hash = await sha256Hex(bytes("asset"));
    const reg = register(empty, hash, SEED_RECORDS[0]);
    expect(lookup(reg, hash)).toEqual([SEED_RECORDS[0]]);
  });

  it("finds nothing after a one-byte change", async () => {
    const reg = seedRegistry(await sha256Hex(bytes("asset")));
    const changed = await sha256Hex(bytes("asseu"));
    expect(changed).not.toBe(await sha256Hex(bytes("asset")));
    expect(lookup(reg, changed)).toEqual([]);
  });

  it("returns both records registered under one hash", async () => {
    const reg = seedRegistry(await sha256Hex(bytes("asset")));
    expect(lookup(reg, await sha256Hex(bytes("asset"))).map((r) => r.chainId)).toEqual([
      1, 137,
    ]);
  });

  it("keeps the record when the metadata URL breaks", () => {
    const view = nftView(SEED_RECORDS[0], false);
    expect(view.imageAvailable).toBe(false);
    expect(view.record).toBe(SEED_RECORDS[0]);
  });
});
