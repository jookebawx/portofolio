// A simulated resolver contract. In the paper (CryptoEx, IEEE ICBC 2025, and its journal version)
// the resolver maps the SHA-256 hash of an asset to NFT records (chain ID, contract address,
// token ID), so an asset can be traced back to its NFTs, across chains, without changing the NFT
// standards. Here the registry is an in-memory Map: no chain is contacted.

export interface NftRecord {
  chainId: number;
  contract: string;
  tokenId: string;
  /** Who registered the entry. The journal version proves this with a signature; the simulation
   * only stores a placeholder and checks nothing. */
  registrant: string;
}

export type Registry = ReadonlyMap<string, readonly NftRecord[]>;

// Fictional addresses, padded with zeros so none can be mistaken for a real contract.
const placeholder = (tail: string) => `0x${tail.padStart(40, "0")}`;
export const CHAIN_NAMES: Readonly<Record<number, string>> = {
  1: "Ethereum mainnet",
  137: "Polygon",
};
export const REGISTRANT = placeholder("B0B");
export const SEED_RECORDS: readonly [NftRecord, NftRecord] = [
  {
    chainId: 1,
    contract: placeholder("A11CE"),
    tokenId: "7",
    registrant: placeholder("A11CE"),
  },
  {
    chainId: 137,
    contract: placeholder("A11CE2"),
    tokenId: "42",
    registrant: placeholder("A11CE"),
  },
];

export async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function register(registry: Registry, hash: string, record: NftRecord): Registry {
  return new Map(registry).set(hash, [...(registry.get(hash) ?? []), record]);
}

export const lookup = (registry: Registry, hash: string): readonly NftRecord[] =>
  registry.get(hash) ?? [];

// The registry as it starts: the sample artwork is registered on two chains.
export const seedRegistry = (sampleHash: string): Registry =>
  SEED_RECORDS.reduce((reg, r) => register(reg, sampleHash, r), new Map() as Registry);

// What a viewer of the NFT sees. The record lives on chain; the image comes through the metadata
// URL, so a broken URL leaves a token with no picture (an "empty NFT") and the record intact.
export const nftView = (record: NftRecord, metadataReachable: boolean) => ({
  record,
  imageAvailable: metadataReachable,
});
