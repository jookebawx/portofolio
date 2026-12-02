import { useEffect, useRef, useState } from "react";
import { resolver } from "../content/site";
import { useT } from "../i18n/LanguageProvider";
import { hrefFor, routePaths } from "../paths";
import { drawProcedural, SIZE } from "./HashDemo";
import {
  CHAIN_NAMES,
  lookup,
  nftView,
  register,
  REGISTRANT,
  type NftRecord,
  type Registry,
  SEED_RECORDS,
  seedRegistry,
  sha256Hex,
} from "./resolver";

type Bytes = Uint8Array<ArrayBuffer>;
type Kind = "sample" | "edit" | "own";
interface Picked {
  kind: Kind;
  fileName?: string;
  hash: string;
}

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Bytes>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject)
          : reject(new Error("PNG export failed")),
      "image/png",
    ),
  );

// The sample artwork as PNG bytes, and the same picture with one pixel changed by one level.
async function sampleFiles(): Promise<{ sample: Bytes; edit: Bytes }> {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2d canvas");
  drawProcedural(ctx, 1);
  const sample = await toPng(canvas);
  const px = ctx.getImageData(0, 0, 1, 1);
  px.data[0] = (px.data[0] ?? 0) ^ 1;
  ctx.putImageData(px, 0, 0);
  return { sample, edit: await toPng(canvas) };
}

function Record({ r, showRegistrant }: { r: NftRecord; showRegistrant?: boolean }) {
  const t = useT();
  return (
    <dl className="resolver-record">
      <div>
        <dt>{t(resolver.chain)}</dt>
        <dd>
          {CHAIN_NAMES[r.chainId]} ({t(resolver.chainId).replace("{id}", String(r.chainId))})
        </dd>
      </div>
      <div>
        <dt>{t(resolver.contract)}</dt>
        <dd>
          <code>{r.contract}</code>
        </dd>
      </div>
      <div>
        <dt>{t(resolver.tokenId)}</dt>
        <dd>
          <code>{r.tokenId}</code>
        </dd>
      </div>
      {showRegistrant && (
        <div>
          <dt>{t(resolver.registrant)}</dt>
          <dd>
            <code>{r.registrant}</code>
          </dd>
        </div>
      )}
    </dl>
  );
}

export function ResolverDemo() {
  const t = useT();
  const [broken, setBroken] = useState(false);
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [files, setFiles] = useState<{ sample: Bytes; edit: Bytes } | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const view = nftView(SEED_RECORDS[0], !broken);

  useEffect(() => {
    sampleFiles().then(async (f) => {
      setFiles(f);
      setRegistry(seedRegistry(await sha256Hex(f.sample)));
    });
  }, []);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawProcedural(ctx, 1);
  }, [view.imageAvailable]);

  async function pick(kind: Kind, bytes: Bytes, fileName?: string) {
    setPicked({ kind, fileName, hash: await sha256Hex(bytes) });
  }

  const found = picked && registry ? lookup(registry, picked.hash) : [];
  const names = { sample: t(resolver.sampleName), edit: t(resolver.editName), own: "" };

  return (
    <div className="demo resolver">
      <p className="lead">{t(resolver.intro)}</p>
      <p className="muted">{t(resolver.simulated)}</p>

      <div className="resolver-step">
        <h3>{t(resolver.stepNft)}</h3>
        <p>{t(resolver.nftExplain)}</p>
        <div className="resolver-nft">
          <figure>
            {view.imageAvailable ? (
              <canvas
                ref={canvasRef}
                width={SIZE}
                height={SIZE}
                role="img"
                aria-label={t(resolver.artworkAlt)}
              />
            ) : (
              <p className="resolver-empty" data-empty-nft>
                {t(resolver.emptyNft)}
              </p>
            )}
          </figure>
          <div className="resolver-nft-side">
            <h4>{t(resolver.record)}</h4>
            <Record r={view.record} />
            <ol className="resolver-chain">
              <li>{t(resolver.chainTokenUri)}</li>
              <li data-broken={broken || undefined}>{t(resolver.chainMetadata)}</li>
              <li data-broken={broken || undefined}>{t(resolver.chainImage)}</li>
            </ol>
          </div>
        </div>
        <p className="actions">
          <button
            type="button"
            className="button"
            aria-pressed={broken}
            onClick={() => setBroken(!broken)}
          >
            {t(resolver.brokenUrl)}
          </button>
        </p>
        <p className="muted">{t(resolver.placeholders)}</p>
      </div>

      <div className="resolver-step">
        <h3>{t(resolver.stepVerify)}</h3>
        <p>{t(resolver.verifyExplain)}</p>
        <div className="demo-actions">
          <button
            type="button"
            className="button"
            disabled={!files}
            aria-pressed={picked?.kind === "sample"}
            onClick={() => files && pick("sample", files.sample)}
          >
            {t(resolver.useSample)}
          </button>
          <button
            type="button"
            className="button"
            disabled={!files}
            aria-pressed={picked?.kind === "edit"}
            onClick={() => files && pick("edit", files.edit)}
          >
            {t(resolver.useEdit)}
          </button>
          <label className="button file-button">
            {t(resolver.useOwn)}
            <input
              type="file"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) pick("own", new Uint8Array(await file.arrayBuffer()), file.name);
              }}
            />
          </label>
        </div>
        {picked && registry && (
          <div className="resolver-result" aria-live="polite">
            <p>
              <span className="muted">{t(resolver.fileLabel)}</span>{" "}
              <strong>{picked.fileName ?? names[picked.kind]}</strong>
            </p>
            <p>
              <span className="muted">{t(resolver.hash)}</span>
              <code className="resolver-hash" data-hash>
                {picked.hash}
              </code>
            </p>
            {found.length > 0 ? (
              <>
                <p>
                  <strong>{t(resolver.found)}</strong>
                </p>
                <ul className="resolver-records" data-records>
                  {found.map((r) => (
                    <li key={`${r.chainId}-${r.contract}-${r.tokenId}`}>
                      <Record r={r} showRegistrant />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <p>
                  <strong data-no-record>{t(resolver.notFound)}</strong>
                </p>
                <p className="actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() =>
                      setRegistry(
                        register(registry, picked.hash, {
                          chainId: 1,
                          contract: SEED_RECORDS[0].contract,
                          tokenId: String(1000 + [...registry.values()].flat().length),
                          registrant: REGISTRANT,
                        }),
                      )
                    }
                  >
                    {t(resolver.register)}
                  </button>
                </p>
              </>
            )}
            {found.some((r) => r.registrant === REGISTRANT) && (
              <p className="muted">{t(resolver.registered)}</p>
            )}
            <p className="muted">{t(resolver.urlNote)}</p>
          </div>
        )}
        <p className="muted">{t(resolver.signatureNote)}</p>
      </div>

      <div className="resolver-step">
        <h3>{t(resolver.stepNext)}</h3>
        <p>{t(resolver.closing)}</p>
        <p className="actions">
          <a className="button" href={`${hrefFor(routePaths.demo)}#gate`}>
            {t(resolver.gateLink)}
          </a>
        </p>
      </div>
    </div>
  );
}
