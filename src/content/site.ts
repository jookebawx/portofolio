import { same, type Localized } from "./i18n";

export type PublicationStatus = "in-press" | "published" | "presented" | "report";

// One owner for status wording and peer-review truth.
export const STATUS: Readonly<
  Record<PublicationStatus, { label: Localized; peerReviewed: boolean }>
> = {
  "in-press": {
    label: { en: "Accepted · Peer reviewed · In press", ja: "採録決定 · 査読付き · 掲載待ち" },
    peerReviewed: true,
  },
  published: {
    label: { en: "Published · Peer reviewed", ja: "出版済み · 査読付き" },
    peerReviewed: true,
  },
  presented: {
    label: { en: "Presented · Not peer reviewed", ja: "発表済み · 査読なし" },
    peerReviewed: false,
  },
  report: {
    label: { en: "Technical report · Not peer reviewed", ja: "研究報告 · 査読なし" },
    peerReviewed: false,
  },
};

export interface Publication {
  id: string;
  status: PublicationStatus;
  title: Localized; // when en !== ja, show the other language beneath in muted text
  authors: Localized;
  venue: Localized;
  year: Localized;
  summary: Localized;
  presentedByAuthor: boolean;
  links: ReadonlyArray<{ label: Localized; href: string }>;
  bibtex?: string;
}

export interface Project {
  id: string;
  title: Localized;
  status: Localized;
  summary: Localized;
  role: Localized;
  href: string;
}

export interface Entry {
  heading: Localized;
  detail?: Localized;
  items?: ReadonlyArray<Localized>;
}

export interface FlowBox {
  label: Localized;
  note?: Localized;
  accent?: boolean;
}

export const sections = {
  research: { en: "Research", ja: "研究" },
  publications: { en: "Publications and talks", ja: "論文・発表" },
  software: { en: "Software", ja: "ソフトウェア" },
  experience: { en: "Experience and teaching", ja: "経歴・教育活動" },
  awards: { en: "Awards and funding", ja: "受賞・研究助成" },
  contact: { en: "Contact", ja: "連絡先" },
} as const satisfies Record<string, Localized>;

// Nav labels and h1 text per page; the route table (src/routes.tsx) attaches paths and components.
export const pages = {
  home: { en: "Home", ja: "ホーム" },
  research: sections.research,
  demo: { en: "Demo", ja: "デモ" },
  publications: { en: "Publications", ja: "論文・発表" },
  about: { en: "About", ja: "経歴" },
} as const satisfies Record<string, Localized>;

// One factual line per page, shown under its link on Home.
export const homeLinks = {
  research: {
    en: "The problem, two figures and the CSS 2026 results.",
    ja: "課題、2つの図、CSS 2026の結果。",
  },
  demo: {
    en: "Try the resolver contract on a file, and the Gate stage on an altered copy.",
    ja: "ファイルでリゾルバコントラクトを、加工した複製でGate段階を試せます。",
  },
  publications: {
    en: "Four publications and talks, with their review status.",
    ja: "4件の論文・発表と、その査読状況。",
  },
  about: {
    en: "Education, experience, awards, methods and the CV.",
    ja: "学歴、経歴、受賞、手法、履歴書。",
  },
} as const satisfies Record<string, Localized>;

export const profile = {
  name: "Samuel Sanjaya",
  nameKana: "サムエル・サンジャヤ",
  role: {
    en: "PhD student · Blockchain researcher · University of Tsukuba",
    ja: "筑波大学 博士後期課程 · ブロックチェーン研究者",
  },
  affiliation: { en: "University of Tsukuba", ja: "筑波大学" },
  program: {
    en: "Risk and Resilience Engineering",
    ja: "リスク・レジリエンス工学学位プログラム",
  },
  location: { en: "Tsukuba, Japan", ja: "茨城県つくば市" },
  headline: {
    en: "Keeping digital assets identifiable and verifiable.",
    ja: "デジタル資産を、識別可能かつ検証可能に。",
  },
  thesis: {
    en: "I study how digital assets can remain identifiable and verifiable when the links around them fail — or when their media is copied and re-minted.",
    ja: "デジタル資産を取り巻くリンクが失われても、メディアが複製されて再ミントされても、資産を識別・検証できる状態に保つ方法を研究しています。",
  },
  email: "samuelsanjaya201@gmail.com",
  github: "https://github.com/jookebawx",
  linkedin: "https://www.linkedin.com/in/samuel-sanjaya-356a35254",
} as const;

const authors: Localized = {
  en: "Samuel Sanjaya, Kazumasa Omote",
  ja: "Samuel Sanjaya，面 和成",
};

export const publications: ReadonlyArray<Publication> = [
  {
    id: "ipsj-jip",
    status: "in-press",
    title: same(
      "Making NFTs Verifiable: Resolver Contract for Tokenized Digital Asset's Integrity and Linkability",
    ),
    authors,
    venue: {
      en: "Journal of Information Processing (IPSJ)",
      ja: "Journal of Information Processing（情報処理学会）",
    },
    year: { en: "In press", ja: "掲載決定" },
    summary: {
      en: "A blockchain registry that maps the cryptographic hash of a digital asset to its NFT record (chain identifier, contract address, token ID), with signature-based access control for attributable registrations.",
      ja: "デジタル資産の暗号学的ハッシュ値をNFTレコード（チェーン識別子、コントラクトアドレス、トークンID）に対応付けるブロックチェーン上のレジストリ。署名に基づくアクセス制御により、登録者を特定できます。",
    },
    presentedByAuthor: false,
    links: [],
  },
  {
    id: "css-2026",
    status: "presented",
    title: {
      en: "Preliminary Study of Source NFT Identification for Copyminted Images",
      ja: "知覚ハッシュとマルチモーダルモデルを用いたコピーミント画像の参照元NFT識別",
    },
    authors,
    venue: {
      en: "Computer Security Symposium 2026 (CSS 2026), 3G1-4, Hamamatsu, Shizuoka, 19–23 October 2026",
      ja: "コンピュータセキュリティシンポジウム 2026（CSS 2026），3G1-4，静岡県浜松市，2026年10月19日–23日",
    },
    year: same("2026"),
    summary: {
      en: "Gate–Rank–Identify: perceptual hashes filter and rank a reference corpus before a multimodal model compares the leading candidates.",
      ja: "Gate–Rank–Identify：知覚ハッシュで参照コーパスを絞り込み順位付けした後、マルチモーダルモデルが上位候補を比較します。",
    },
    presentedByAuthor: true,
    links: [],
  },
  {
    id: "icbc-2025",
    status: "published",
    title: same(
      "Resolver Contract: Toward an NFT Verification Method with Enhanced Linkability",
    ),
    authors,
    venue: {
      en: "CryptoEx workshop, IEEE ICBC 2025",
      ja: "CryptoExワークショップ（IEEE ICBC 2025併催）",
    },
    year: same("2025"),
    summary: {
      en: "A resolver smart contract registers, maps and stores an asset's hash with its NFT information, so the asset can be verified when its URL is broken, including NFTs minted on different blockchain networks.",
      ja: "リゾルバスマートコントラクトが資産のハッシュ値とNFT情報を登録・対応付け・保存し、URLが失われた場合でも資産を検証できます。異なるブロックチェーン上でミントされたNFTにも対応します。",
    },
    presentedByAuthor: true,
    links: [
      {
        label: { en: "Read peer-reviewed paper", ja: "査読付き論文を読む" },
        href: "https://doi.org/10.1109/ICBC64466.2025.11185069",
      },
      { label: same("DBLP"), href: "https://dblp.org/rec/conf/icbc2/SanjayaO25" },
    ],
    bibtex: `@inproceedings{sanjaya2025resolver,
  title = {Resolver Contract: Toward an NFT Verification Method with Enhanced Linkability},
  author = {Sanjaya, Samuel and Omote, Kazumasa},
  booktitle = {2025 IEEE International Conference on Blockchain and Cryptocurrency (ICBC)},
  year = {2025},
  doi = {10.1109/ICBC64466.2025.11185069}
}`,
  },
  {
    id: "csec-2024",
    status: "report",
    title: {
      en: "Toward an NFT Verification Method with Enhanced Linkability",
      ja: "リンカビリティを強化したNFT検証方式に向けて",
    },
    authors,
    venue: {
      en: "IPSJ SIG Technical Report, Computer Security (CSEC), 2024-CSEC-107(26), pp. 1–8, Fukui, 3–4 December 2024",
      ja: "情報処理学会研究報告，コンピュータセキュリティ研究会，2024-CSEC-107(26)，pp.1-8，福井県福井市，2024年12月3-4日",
    },
    year: same("2024"),
    summary: {
      en: "The first report of the resolver contract idea.",
      ja: "リゾルバコントラクトの構想を最初に報告したものです。",
    },
    presentedByAuthor: true,
    links: [],
  },
];

export const researchFigures = {
  problem: {
    en: "Blockchain can preserve a token record while the media it references disappears, changes, or is copied elsewhere. My research asks how the relationship between record and asset can stay inspectable.",
    ja: "ブロックチェーンはトークンの記録を保持できますが、その記録が参照するメディアは消失したり、変更されたり、別の場所へ複製されたりします。記録と資産の関係を検証可能な状態に保つ方法を研究しています。",
  },
  resolver: {
    title: { en: "Figure 1: Resolver contract", ja: "図1：リゾルバコントラクト" },
    boxes: [
      {
        label: { en: "Digital asset", ja: "デジタル資産" },
        note: { en: "the media file itself", ja: "メディアファイルそのもの" },
      },
      {
        label: same("SHA-256"),
        note: { en: "cryptographic hash of the asset", ja: "資産の暗号学的ハッシュ値" },
      },
      {
        label: { en: "Resolver contract", ja: "リゾルバコントラクト" },
        note: { en: "on-chain registry", ja: "オンチェーンのレジストリ" },
        accent: true,
      },
      {
        label: { en: "NFT record", ja: "NFTレコード" },
        note: {
          en: "chain ID, contract address, token ID",
          ja: "チェーンID、コントラクトアドレス、トークンID",
        },
      },
    ] satisfies ReadonlyArray<FlowBox>,
    caption: {
      en: "The resolver contract maps the hash of a digital asset to its NFT record. This allows the asset–NFT link to be verified after minting and looked up across chains, without changing existing NFT standards. Registrations are signed, so they are attributable and auditable.",
      ja: "リゾルバコントラクトは、デジタル資産のハッシュ値をNFTレコードに対応付けます。これにより、既存のNFT標準を変更することなく、ミント後に資産とNFTの対応を検証し、複数のチェーンをまたいで検索できます。登録には署名が必要なため、登録者を特定し監査できます。",
    },
  },
  pipeline: {
    title: { en: "Figure 2: Gate–Rank–Identify", ja: "図2：Gate–Rank–Identify" },
    boxes: [
      {
        label: { en: "Query image", ja: "クエリ画像" },
        note: { en: "copied or altered", ja: "複製・改変された画像" },
      },
      {
        label: same("Gate"),
        note: {
          en: "four perceptual hashes filter the reference corpus",
          ja: "4種類の知覚ハッシュで参照コーパスを絞り込む",
        },
        accent: true,
      },
      {
        label: same("Rank"),
        note: {
          en: "candidates are scored and the top 100 kept",
          ja: "候補をスコア順に並べ、上位100件を残す",
        },
        accent: true,
      },
      {
        label: same("Identify"),
        note: {
          en: "a multimodal model compares numbered collages",
          ja: "マルチモーダルモデルが番号付きコラージュを比較する",
        },
        accent: true,
      },
      {
        label: { en: 'One NFT record, or "none"', ja: "1件のNFTレコード、または「該当なし」" },
      },
    ] satisfies ReadonlyArray<FlowBox>,
    caption: {
      en: "Near-duplicate detection finds similar NFTs but cannot say which record is the source. Gate–Rank–Identify narrows a large reference corpus to one NFT record.",
      ja: "近似複製検出は類似したNFTを見つけられますが、どのレコードが参照元かは特定できません。Gate–Rank–Identifyは、大規模な参照コーパスから1件のNFTレコードに絞り込みます。",
    },
  },
  results: {
    label: {
      en: "CSS 2026 · Preliminary · Not peer reviewed",
      ja: "CSS 2026 · 予備的結果 · 査読なし",
    },
    figures: [
      {
        value: "99.38%",
        label: {
          en: "of 92,270 queries kept the correct record after the hash-only Gate",
          ja: "92,270件のクエリのうち、ハッシュのみのGate通過後に正解レコードが残った割合",
        },
      },
      {
        value: "14,033",
        label: {
          en: "candidate records per query on average after Gate alone",
          ja: "Gateのみの場合の1クエリあたり平均候補数",
        },
      },
      {
        value: "85.00%",
        label: {
          en: "highest end-to-end identification rate, on a fixed 1,200-query sample (20×5 configuration)",
          ja: "固定1,200クエリでの最高エンドツーエンド識別率（20×5構成）",
        },
      },
    ],
    note: {
      en: "The balanced configuration (4×25) reached 92.25% candidate-set accuracy and 83.00% identification at 16.6 seconds per query. The reference corpus holds 100,206 NFT records.",
      ja: "バランスの取れた構成（4×25）では、候補集合正解率92.25%、識別率83.00%、1クエリあたり平均16.6秒でした。参照コーパスは100,206件のNFTレコードです。",
    },
  },
} as const;

export const projects: ReadonlyArray<Project> = [
  {
    id: "resolver-prototype",
    title: { en: "Resolver contract prototype", ja: "リゾルバコントラクトのプロトタイプ" },
    status: {
      en: "Graduate research · Public repository",
      ja: "大学院研究 · 公開リポジトリ",
    },
    summary: {
      en: "A research implementation that associates a digital asset’s SHA-256 hash with its NFT identifiers to support integrity checks and reverse lookup.",
      ja: "デジタル資産のSHA-256ハッシュ値をNFT識別子に対応付け、完全性検証と逆引きを可能にする研究用実装。",
    },
    role: {
      en: "Method design, Solidity implementation, test-network evaluation, and verification interface.",
      ja: "方式設計、Solidity実装、テストネットでの評価、検証用インターフェース。",
    },
    href: "https://github.com/jookebawx/hashmap",
  },
  {
    id: "arcana",
    title: same("ARCANA"),
    status: { en: "Bachelor thesis · Public repository", ja: "卒業研究 · 公開リポジトリ" },
    summary: {
      en: "A bachelor's thesis prototype for tamper-proof digital document storage. A document's SHA-256 hash is signed by its author and by authenticators with ECDSA wallets, then recorded on a custom blockchain written in Python. The web interface uses Flask, with AWS for storage.",
      ja: "改ざんを防ぐ電子文書保管システムの卒業研究プロトタイプ。文書のSHA-256ハッシュ値に作成者と認証者がECDSAウォレットで署名し、Pythonで実装した独自ブロックチェーンに記録します。WebインターフェースにはFlask、保存にはAWSを使用。",
    },
    role: {
      en: "Blockchain design, application engineering, and security analysis in a three-person thesis team with Kawasaki Ritsu and Chawan Riddhi, advised by Prof. Shin Sanggyu.",
      ja: "Kawasaki Ritsu、Chawan Riddhiとの3名の卒業研究チームで、ブロックチェーン設計、アプリケーション開発、セキュリティ分析を担当。指導教員はShin Sanggyu教授。",
    },
    href: "https://github.com/jookebawx/arcana",
  },
];

export const experience: ReadonlyArray<Entry> = [
  {
    heading: {
      en: "Socialpath · Part-time blockchain development · August 2026–present",
      ja: "Socialpath · ブロックチェーン開発（パートタイム） · 2026年8月–現在",
    },
    detail: {
      en: "Smart contracts and verification tooling for a content-authenticity system.",
      ja: "コンテンツ真正性システム向けのスマートコントラクトと検証ツールの開発。",
    },
  },
  {
    heading: {
      en: "Teaching assistant · University of Tsukuba",
      ja: "ティーチング・アシスタント · 筑波大学",
    },
    items: [
      {
        en: "リスクレジリエンス工学修士演習I・II (Master's Seminar in Risk and Resilience Engineering I and II)",
        ja: "リスクレジリエンス工学修士演習I・II",
      },
      {
        en: "リスクレジリエンス工学グループPBL演習 (Group PBL Seminar in Risk and Resilience Engineering)",
        ja: "リスクレジリエンス工学グループPBL演習",
      },
      {
        en: "サイバーセキュリティ特論 (Advanced Topics in Cybersecurity)",
        ja: "サイバーセキュリティ特論",
      },
    ],
  },
  {
    heading: {
      en: "Learning group lead · Smart contract development",
      ja: "輪講グループリーダー · スマートコントラクト開発",
    },
    detail: {
      en: "Leads a learning group on smart contract development in リスクレジリエンス工学輪講I.",
      ja: "リスクレジリエンス工学輪講Iにて、スマートコントラクト開発の学習グループを主導。",
    },
  },
];

export const awards: ReadonlyArray<Localized> = [
  {
    en: "Excellence Award (優秀賞) · Master's Program in Risk and Resilience Engineering, University of Tsukuba · March 2026",
    ja: "優秀賞 · 筑波大学 リスク・レジリエンス工学学位プログラム（博士前期課程） · 2026年3月",
  },
  {
    en: "Mitsubishi UFJ Trust Scholarship Foundation scholarship · Current",
    ja: "三菱UFJ信託奨学財団 奨学生 · 現在",
  },
  { en: "JST SPRING/BOOST · Current", ja: "JST SPRING/BOOST · 現在" },
];

export const cv = {
  education: [
    {
      en: "PhD student, Risk and Resilience Engineering · University of Tsukuba · April 2026–present",
      ja: "博士後期課程 リスク・レジリエンス工学 · 筑波大学 · 2026年4月–現在",
    },
    {
      en: "M.Eng., Risk and Resilience Engineering · University of Tsukuba · 2024–2026",
      ja: "修士（工学） リスク・レジリエンス工学 · 筑波大学 · 2024年–2026年",
    },
    {
      en: "B.E., Applied Computer Engineering · Tokai University · 2020–2024",
      ja: "学士（工学） Applied Computer Engineering · 東海大学 · 2020年–2024年",
    },
  ],
  methods: [
    {
      en: "Blockchain and smart-contract prototyping",
      ja: "ブロックチェーンとスマートコントラクトのプロトタイピング",
    },
    {
      en: "NFT integrity and linkability analysis",
      ja: "NFTの完全性とリンカビリティの分析",
    },
    { en: "Perceptual image hashing", ja: "知覚画像ハッシュ" },
    { en: "Multimodal evaluation workflows", ja: "マルチモーダル評価ワークフロー" },
    { en: "Python, Solidity, and Web3.js", ja: "Python、Solidity、Web3.js" },
  ],
  languages: [
    { en: "Indonesian · Native", ja: "インドネシア語 · 母語" },
    { en: "Japanese · JLPT N1", ja: "日本語 · JLPT N1" },
    { en: "English · TOEIC L&R 980", ja: "英語 · TOEIC L&R 980" },
    { en: "Chinese · Conversational", ja: "中国語 · 日常会話" },
  ],
} as const satisfies Record<string, ReadonlyArray<Localized>>;

export const demo = {
  title: { en: "Try the Gate stage", ja: "Gate段階を試す" },
  intro: {
    en: "Change the copy with the controls below. They include the manipulations used to build the paper's synthetic queries. The page computes perceptual hashes of both images and applies the Gate rule from the paper. Everything runs in your browser; no image is uploaded.",
    ja: "下のコントロールで複製画像を変更してください。論文の合成クエリの作成に使用した加工が含まれています。両方の画像の知覚ハッシュを計算し、論文のGate条件を適用します。すべてブラウザ内で実行され、画像はアップロードされません。",
  },
  note: {
    en: "The demo is a browser port of the four ImageHash functions the research code uses (phash, average_hash, colorhash and crop_resistant_hash), with the same thresholds. On test images it produces the same hashes as the Python library. The browser draws and scales the pictures here, so results for a real file can differ by a few bits from the research pipeline. The Rank and Identify stages need the full reference corpus and a multimodal model, so they are not run here.",
    ja: "このデモは、研究コードが使用するImageHashの4つの関数（phash、average_hash、colorhash、crop_resistant_hash）を、同じ閾値でブラウザ上に移植したものです。テスト画像ではPythonライブラリと同じハッシュ値になります。ここでは画像の描画と拡大縮小をブラウザが行うため、実際のファイルでは研究用パイプラインと数ビット異なる場合があります。Rank・Identify段階は参照コーパス全体とマルチモーダルモデルを必要とするため、ここでは実行しません。",
  },
  rule: {
    en: "Gate rule from the paper (CSS 2026, eq. 3): a reference passes if any one hash is within its threshold. sHash compares the closest pair of image segments.",
    ja: "論文（CSS 2026、式3）のGate条件：いずれか1つのハッシュが閾値以内であれば通過します。sHashは最も近いセグメントの組で比較します。",
  },
  crop: { en: "Crop", ja: "クロップ" },
  downscale: { en: "Downscale", ja: "低解像度化" },
  groupPaper: { en: "Manipulations used in the paper", ja: "論文で使用した加工" },
  groupExtra: { en: "Other manipulations", ja: "その他の加工" },
  flipH: { en: "Flip horizontally", ja: "左右反転" },
  flipV: { en: "Flip vertically", ja: "上下反転" },
  rotate: { en: "Rotate", ja: "回転" },
  shrink: { en: "Shrink onto a background", ja: "縮小して背景に配置" },
  border: { en: "Border", ja: "枠の追加" },
  pixelation: { en: "Pixelation", ja: "ピクセル化" },
  overlay: { en: "Text and shape overlay", ja: "文字・図形の重畳" },
  contrast: { en: "Contrast", ja: "コントラスト" },
  saturation: { en: "Saturation (0% is grayscale)", ja: "彩度（0%でグレースケール）" },
  tilt: { en: "Tilt", ja: "傾き" },
  reset: { en: "Reset", ja: "リセット" },
  presetsHeading: { en: "Try an example", ja: "例を試す" },
  presetExact: { en: "Exact copy", ja: "完全な複製" },
  presetFlip: { en: "Flipped", ja: "反転" },
  presetRotate: { en: "Rotated 90°", ja: "90°回転" },
  presetCrop: { en: "Cropped and rescaled", ja: "クロップと再拡大" },
  presetShrink: { en: "Shrunk onto a background", ja: "縮小して背景に配置" },
  presetBorder: { en: "Border added", ja: "枠を追加" },
  presetOverlay: { en: "Overlay added", ja: "文字・図形を重畳" },
  presetPixelate: { en: "Pixelated", ja: "ピクセル化" },
  presetColour: { en: "Grayscale", ja: "グレースケール" },
  presetUnrelated: { en: "Unrelated image", ja: "無関係な画像" },
  withinList: { en: "Hashes within threshold", ja: "閾値以内のハッシュ" },
  none: { en: "None", ja: "なし" },
  total: { en: "Total", ja: "合計" },
  score: { en: "Score", ja: "スコア" },
  brightness: { en: "Brightness", ja: "明るさ" },
  hue: { en: "Hue shift", ja: "色相シフト" },
  different: { en: "Different image", ja: "別の画像" },
  ownImage: { en: "Use your own image", ja: "自分の画像を使う" },
  pass: { en: "Passes Gate: kept as a candidate", ja: "Gate通過：候補として残る" },
  fail: { en: "Fails Gate: removed from the candidates", ja: "Gate不通過：候補から除外" },
  rank: { en: "Rank score (sum over four hashes)", ja: "Rankスコア（4種類のハッシュの合計）" },
  gateRole: {
    en: "Gate does not make the final decision. It removes clearly unrelated references while keeping the correct record, so an unrelated image can still pass on one hash. Rank and Identify deal with those.",
    ja: "Gateの役割は最終判定ではなく、明らかに無関係な参照を除きながら正解候補をできるだけ残すことです。そのため、無関係な画像が1つのハッシュで通過する場合があります。それらは後段のRankとIdentifyが扱います。",
  },
  verdict: { en: "Gate verdict", ja: "Gateの判定" },
  bitsHeading: { en: "Bit differences", ja: "ビットの差分" },
  bitsDiffer: { en: "{n} of {total} bits differ", ja: "{total}ビット中{n}ビットが異なる" },
  hsvNote: {
    en: "14 colour values, 3 bits each, two values per row",
    ja: "14個の色の値、各3ビット（1行に2つの値）",
  },
  sHashNote: { en: "Closest pair of segments", ja: "最も近いセグメントの組" },
  original: { en: "Original", ja: "元の画像" },
  copy: { en: "Copy", ja: "複製" },
  colHash: { en: "Hash", ja: "ハッシュ" },
  colDistance: { en: "Distance", ja: "距離" },
  colThreshold: { en: "Threshold", ja: "閾値" },
  colResult: { en: "Result", ja: "結果" },
  within: { en: "Within threshold", ja: "閾値以内" },
  outside: { en: "Over threshold", ja: "閾値超過" },
  alt: {
    en: "Sample image, shown as a canvas",
    ja: "サンプル画像（キャンバス表示）",
  },
  seesTitle: {
    en: "What the hash sees",
    ja: "ハッシュから見た画像",
  },
  tabPixels: {
    en: "Pixel difference",
    ja: "ピクセル差分",
  },
  farAway: {
    en: "Seen from far away (32×32)",
    ja: "遠くから見た画像（32×32）",
  },
  gray8: {
    en: "8×8 grayscale",
    ja: "8×8グレースケール",
  },
  aboveAvg: {
    en: "Above the average",
    ja: "平均より明るいセル",
  },
  segmentsOf: {
    en: "{name} · {n} segments",
    ja: "{name} · セグメント{n}個",
  },
  unchanged: {
    en: "Unchanged",
    ja: "変化なし",
  },
  largeChange: {
    en: "Large change",
    ja: "大きな変化",
  },
  changedShare: {
    en: "Pixels changed noticeably",
    ja: "目立って変化したピクセル",
  },
  explainP: {
    en: "pHash looks at the image the way you would from far away: it keeps the big shapes and where light and dark sit, and ignores small details. {n} of 64 bits differ; the threshold is 17.",
    ja: "pHashは画像を遠くから見たときのように捉えます。大きな形と明暗の配置を残し、細部は無視します。64ビット中{n}ビットが異なり、閾値は17です。",
  },
  explainPTech: {
    en: "Technically: a discrete cosine transform of the 32×32 grayscale image, keeping the 8×8 lowest frequencies.",
    ja: "技術的には、32×32のグレースケール画像に離散コサイン変換を適用し、低周波の8×8成分を残します。",
  },
  explainA: {
    en: "aHash shrinks each image to 8×8 grayscale and marks the cells brighter than the image's own average. {n} of 64 bits differ; the threshold is 8.",
    ja: "aHashは画像を8×8のグレースケールに縮小し、画像全体の平均より明るいセルを記録します。64ビット中{n}ビットが異なり、閾値は8です。",
  },
  explainH: {
    en: "HSV hash sorts every pixel into black, gray, or one of six hues in faint or bright tones, and stores how much of the image falls in each as 14 values from 0 to 7. {n} of 42 bits differ; the threshold is 3.",
    ja: "HSVハッシュは各ピクセルを黒、灰色、または6つの色相（淡い色・鮮やかな色）に分類し、それぞれの割合を0〜7の14個の値として記録します。42ビット中{n}ビットが異なり、閾値は3です。",
  },
  explainS: {
    en: "sHash splits each image into bright and dark regions and hashes each region on its own (dashed outlines). The distance is the closest pair, one region from each image (solid outlines): {n} bits apart; the threshold is 18.",
    ja: "sHashは画像を明るい領域と暗い領域に分け、領域ごとにハッシュを計算します（点線）。距離は各画像から1つずつ選んだ最も近い領域の組（実線）で測り、{n}ビット異なります。閾値は18です。",
  },
  explainPixels: {
    en: "Not a hash: this compares the two images pixel by pixel. A naive comparison like this sees a large change even when the hashes still match.",
    ja: "これはハッシュではなく、2つの画像をピクセルごとに比較したものです。このような単純な比較では、ハッシュが一致していても大きな変化として扱われます。",
  },
  readoutLabel: {
    en: "Current distances",
    ja: "現在の距離",
  },
  readoutPass: { en: "Passes Gate", ja: "Gate通過" },
  readoutFail: { en: "Fails Gate", ja: "Gate不通過" },
  hsvBlack: {
    en: "Black",
    ja: "黒",
  },
  hsvGray: {
    en: "Gray",
    ja: "灰色",
  },
  hsvFaint: {
    en: "Faint {hue}",
    ja: "淡い{hue}",
  },
  hsvBright: {
    en: "Bright {hue}",
    ja: "鮮やかな{hue}",
  },
  hueNames: {
    en: "red-orange|yellow-green|green|cyan-blue|blue-violet|magenta",
    ja: "赤橙|黄緑|緑|青緑|青紫|マゼンタ",
  },
} as const satisfies Record<string, Localized>;

export const resolver = {
  title: { en: "Try the resolver contract", ja: "リゾルバコントラクトを試す" },
  intro: {
    en: 'From "Resolver Contract: Toward an NFT Verification Method with Enhanced Linkability" (CryptoEx, IEEE ICBC 2025) and its journal version.',
    ja: "「Resolver Contract: Toward an NFT Verification Method with Enhanced Linkability」（CryptoEx、IEEE ICBC 2025）とその論文誌版にもとづきます。",
  },
  simulated: {
    en: "Simulated in your browser: no blockchain is contacted and no file is uploaded.",
    ja: "ブラウザ内のシミュレーションです。ブロックチェーンには接続せず、ファイルもアップロードしません。",
  },
  jumpLabel: { en: "On this page", ja: "このページの内容" },
  jumpResolver: { en: "Resolver contract", ja: "リゾルバコントラクト" },
  jumpGate: { en: "Gate stage", ja: "Gate段階" },
  stepNft: { en: "1. An NFT and its asset", ja: "1. NFTとその作品ファイル" },
  nftExplain: {
    en: "An NFT stores a tokenURI. It leads to a metadata file, and the metadata holds the image URL. The asset itself carries no link back to its NFT.",
    ja: "NFTが持つのはtokenURIです。これがメタデータを指し、メタデータに画像のURLが入っています。作品ファイルの側には、NFTへ戻るリンクがありません。",
  },
  chainTokenUri: { en: "tokenURI", ja: "tokenURI" },
  chainMetadata: { en: "Metadata", ja: "メタデータ" },
  chainImage: { en: "Image URL", ja: "画像URL" },
  brokenUrl: { en: "Break the metadata URL", ja: "メタデータURLを切断" },
  emptyNft: {
    en: "Empty NFT: the token record still exists, but its image can no longer be reached.",
    ja: "空のNFT：トークンの記録は残っていますが、画像に到達できません。",
  },
  artworkAlt: {
    en: "Sample artwork, shown as a canvas",
    ja: "サンプル作品（キャンバス表示）",
  },
  record: { en: "NFT record", ja: "NFTの記録" },
  chain: { en: "Chain", ja: "チェーン" },
  contract: { en: "Contract", ja: "コントラクト" },
  tokenId: { en: "Token ID", ja: "トークンID" },
  chainId: { en: "chain ID {id}", ja: "チェーンID {id}" },
  placeholders: {
    en: "Contract addresses and token IDs are made-up placeholders.",
    ja: "コントラクトアドレスとトークンIDは架空のダミーです。",
  },
  stepVerify: {
    en: "2. Verify an asset with the resolver",
    ja: "2. リゾルバで作品ファイルを照合する",
  },
  verifyExplain: {
    en: "The resolver maps the SHA-256 hash of a file to the NFT records registered for it.",
    ja: "リゾルバは、ファイルのSHA-256ハッシュを、登録されているNFTの記録に対応づけます。",
  },
  useSample: { en: "Use the sample artwork", ja: "サンプル作品を使う" },
  useEdit: { en: "Use a one-pixel edit", ja: "1ピクセルだけ変えたものを使う" },
  useOwn: { en: "Use your own file", ja: "自分のファイルを使う" },
  fileLabel: { en: "File", ja: "ファイル" },
  sampleName: { en: "Sample artwork", ja: "サンプル作品" },
  editName: { en: "Sample artwork, one pixel changed", ja: "サンプル作品（1ピクセル変更）" },
  hash: { en: "SHA-256", ja: "SHA-256" },
  found: { en: "NFT records found for this file", ja: "このファイルに登録されているNFTの記録" },
  notFound: {
    en: "No NFT record for this exact file",
    ja: "このファイルそのものに対応するNFTの記録はありません",
  },
  urlNote: {
    en: "The resolver works from the file itself, so a broken URL does not matter.",
    ja: "リゾルバはファイルそのものを使うため、URLが切れていても影響しません。",
  },
  register: { en: "Register this file", ja: "このファイルを登録する" },
  registered: {
    en: "Registered under a made-up record. It stays in this page's memory until you reload.",
    ja: "架空の記録として登録しました。ページを再読み込みするまで、このページのメモリ上にだけ残ります。",
  },
  registrant: { en: "Registered by", ja: "登録者" },
  signatureNote: {
    en: "The journal version adds signature-based registration, so entries are attributable. This simulation stores a placeholder registrant and checks no signature.",
    ja: "論文誌版では署名にもとづく登録を加え、登録内容の主体を特定できるようにしています。このシミュレーションでは登録者にダミーの値を保存するだけで、署名の検証は行いません。",
  },
  stepNext: { en: "3. Beyond exact matches", ja: "3. 完全一致のその先" },
  closing: {
    en: "An exact hash changes completely after a one-pixel edit. Finding the source of altered copies needs perceptual hashes: try the Gate stage below.",
    ja: "完全一致のハッシュは、1ピクセルの編集で全く別の値になります。加工された複製の元を探すには知覚ハッシュが必要です。下のGate段階を試してください。",
  },
  gateLink: { en: "Go to the Gate stage", ja: "Gate段階へ" },
} as const satisfies Record<string, Localized>;

export const ui = {
  skip: { en: "Skip to main content", ja: "本文へスキップ" },
  navLabel: { en: "Primary navigation", ja: "メインナビゲーション" },
  language: { en: "Language", ja: "言語" },
  downloadCv: { en: "Download CV (PDF)", ja: "履歴書をダウンロード（PDF）" },
  email: { en: "Email Samuel", ja: "メールを送る" },
  copyBibtex: { en: "Copy BibTeX", ja: "BibTeXをコピー" },
  copied: { en: "Copied", ja: "コピーしました" },
  presentedBy: { en: "Presented by Samuel Sanjaya", ja: "発表者：Samuel Sanjaya" },
  notFound: { en: "Page not found.", ja: "ページが見つかりません。" },
  backHome: { en: "Back to home", ja: "ホームへ戻る" },
  footer: {
    en: "No analytics, no trackers, no remote data collection.",
    ja: "アクセス解析、トラッカー、外部へのデータ送信はありません。",
  },
  education: { en: "Education", ja: "学歴" },
  methods: { en: "Methods", ja: "手法" },
  languages: { en: "Languages", ja: "語学" },
  authors: { en: "Authors", ja: "著者" },
  repository: { en: "GitHub repository", ja: "GitHubリポジトリ" },
  role: { en: "Role", ja: "担当" },
  opensNewTab: { en: "opens in a new tab", ja: "新しいタブで開きます" },
  results: { en: "Results", ja: "結果" },
  pageTitle: {
    en: "Samuel Sanjaya — Blockchain researcher",
    ja: "サムエル・サンジャヤ — ブロックチェーン研究者",
  },
} as const satisfies Record<string, Localized>;
