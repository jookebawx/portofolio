import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import type { Lang, Localized } from "./content/i18n";
import {
  awards,
  cv,
  demo,
  experience,
  homeLinks,
  pages,
  profile,
  projects,
  publications,
  researchFigures,
  resolver,
  sections,
  STATUS,
  ui,
  type FlowBox,
  type Publication,
} from "./content/site";
import { HashDemo } from "./demo/HashDemo";
import { ResolverDemo } from "./demo/ResolverDemo";
import { useLang, useT } from "./i18n/LanguageProvider";
import { hrefFor, routePaths } from "./paths";

// The public CV (no phone number), built from the LaTeX source and copied to public/cv/.
const CV_URL = `${import.meta.env.BASE_URL}cv/Samuel_Sanjaya_CV.pdf`;

export function ExternalLink({
  href,
  label,
  className,
  children,
}: {
  href: string;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${label}, ${t(ui.opensNewTab)}`}
    >
      {children}
    </a>
  );
}

// The name rises word by word. In Japanese the katakana reading sits on its own line above it.
function Name() {
  const { lang } = useLang();
  return (
    <h1>
      {lang === "ja" && (
        <>
          <span className="name-kana" lang="ja">
            {profile.nameKana}
          </span>{" "}
        </>
      )}
      <span className="name-latin" lang="en">
        {profile.name.split(" ").map((word, i) => (
          <Fragment key={word}>
            {i > 0 && " "}
            <span className="hl" style={{ "--i": i } as CSSProperties}>
              <span>{word}</span>
            </span>
          </Fragment>
        ))}
      </span>
    </h1>
  );
}

function Hero() {
  const t = useT();
  const published = publications.find((p) => p.id === "icbc-2025");
  const working = publications.find((p) => p.id === "css-2026");
  const doi = published?.links[0];
  const links = ["research", "demo", "publications", "about"] as const;
  return (
    <section className="hero" aria-label={profile.name}>
      <div className="hero-copy">
        <div>
          <Name />
          <p className="hero-role">{t(profile.role)}</p>
        </div>
        <div className="hero-text">
          <p className="hero-lead">{t(profile.headline)}</p>
          <p className="lead">{t(profile.thesis)}</p>
        </div>
      </div>
      <div className="hero-blocks">
        {published && doi && (
          <ExternalLink
            className="block block--published"
            href={doi.href}
            label={t(published.title)}
          >
            <span className="block-top">
              <span>01</span>
              <span>{t(STATUS[published.status].label)}</span>
            </span>
            <span className="block-title">{t(published.title)}</span>
            <span className="block-venue">
              {t(published.venue)}{" "}
              <span className="arrow" aria-hidden="true">
                →
              </span>
            </span>
          </ExternalLink>
        )}
        {working && (
          <a
            className="block block--working"
            href={`${hrefFor(routePaths.publications)}#${working.id}`}
          >
            <span className="block-top">
              <span>02</span>
              <span>{t(STATUS[working.status].label)}</span>
            </span>
            <span className="block-title block-title--small">{t(working.title)}</span>
          </a>
        )}
      </div>
      <ul className="hero-strip">
        {links.map((id) => (
          <li key={id}>
            <a href={hrefFor(routePaths[id])}>
              <strong>{t(pages[id])}</strong>
              <span>{t(homeLinks[id])}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HomePage() {
  return <Hero />;
}

// A section with an h2, or, as the first block of a page, the h1 that names the page.
function Section({
  id,
  title,
  level = 2,
  children,
}: {
  id: string;
  title: Localized;
  level?: 1 | 2;
  children: ReactNode;
}) {
  const t = useT();
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`} data-reveal>
      <Heading id={`${id}-title`}>{t(title)}</Heading>
      <div className="section-body">{children}</div>
    </section>
  );
}

function Flow({
  title,
  boxes,
  caption,
}: {
  title: Localized;
  boxes: ReadonlyArray<FlowBox>;
  caption: Localized;
}) {
  const t = useT();
  return (
    <figure className="figure" data-reveal>
      <figcaption className="figure-title">{t(title)}</figcaption>
      <ol className="flow">
        {boxes.map((box, i) => (
          <li
            key={box.label.en}
            className={box.accent ? "flow-box flow-box--key" : "flow-box"}
            style={{ "--i": i } as CSSProperties}
          >
            <strong>{t(box.label)}</strong>
            {box.note && <span>{t(box.note)}</span>}
          </li>
        ))}
      </ol>
      <p className="figure-caption">{t(caption)}</p>
    </figure>
  );
}

export function ResearchPage() {
  const t = useT();
  const { resolver, pipeline, results, problem } = researchFigures;
  return (
    <Section id="research" title={pages.research} level={1}>
      <p className="lead">{t(problem)}</p>
      <Flow title={resolver.title} boxes={resolver.boxes} caption={resolver.caption} />
      <Flow title={pipeline.title} boxes={pipeline.boxes} caption={pipeline.caption} />
      <div className="results">
        <h3>{t(ui.results)}</h3>
        <p className="muted">{t(results.label)}</p>
        <dl className="stats">
          {results.figures.map((f) => (
            <div key={f.value}>
              <dt>{f.value}</dt>
              <dd>{t(f.label)}</dd>
            </div>
          ))}
        </dl>
        <p>{t(results.note)}</p>
      </div>
    </Section>
  );
}

// An h2 block inside the Demo page, a jump target for the list under the h1.
function DemoSection({
  id,
  title,
  children,
}: {
  id: string;
  title: Localized;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <section id={id} className="demo-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{t(title)}</h2>
      {children}
    </section>
  );
}

export function DemoPage() {
  const t = useT();
  const jumps = [
    { id: "resolver", label: resolver.jumpResolver },
    { id: "gate", label: resolver.jumpGate },
  ];
  return (
    <Section id="demo" title={pages.demo} level={1}>
      <ul className="actions" aria-label={t(resolver.jumpLabel)}>
        {jumps.map(({ id, label }) => (
          <li key={id}>
            <a className="button" href={`${hrefFor(routePaths.demo)}#${id}`}>
              {t(label)}
            </a>
          </li>
        ))}
      </ul>
      <DemoSection id="resolver" title={resolver.title}>
        <ResolverDemo />
      </DemoSection>
      <DemoSection id="gate" title={demo.title}>
        <HashDemo />
      </DemoSection>
    </Section>
  );
}

function PublicationEntry({ pub }: { pub: Publication }) {
  const t = useT();
  const { lang } = useLang();
  const [copied, setCopied] = useState(false);
  const other: Lang = lang === "en" ? "ja" : "en";
  const status = STATUS[pub.status];

  async function copyBibtex() {
    try {
      await navigator.clipboard.writeText(pub.bibtex ?? "");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article id={pub.id} className="publication">
      <p className="publication-year">{t(pub.year)}</p>
      <div>
        <h3>{t(pub.title)}</h3>
        {pub.title.en !== pub.title.ja && (
          <p className="muted" lang={other}>
            {pub.title[other]}
          </p>
        )}
        <p className="publication-status">{t(status.label)}</p>
        <p className="muted">{t(pub.authors)}</p>
        <p className="muted">{t(pub.venue)}</p>
        {pub.presentedByAuthor && <p className="muted">{t(ui.presentedBy)}</p>}
        <p>{t(pub.summary)}</p>
        {(pub.links.length > 0 || pub.bibtex) && (
          <p className="actions">
            {pub.links.map((link) => (
              <ExternalLink key={link.href} href={link.href} label={t(link.label)}>
                {t(link.label)}
              </ExternalLink>
            ))}
            {pub.bibtex && (
              <button type="button" className="button" onClick={copyBibtex}>
                {t(copied ? ui.copied : ui.copyBibtex)}
              </button>
            )}
          </p>
        )}
      </div>
    </article>
  );
}

export function PublicationsPage() {
  return (
    <Section id="publications" title={sections.publications} level={1}>
      {publications.map((pub) => (
        <PublicationEntry key={pub.id} pub={pub} />
      ))}
    </Section>
  );
}

function CvColumn({ title, lines }: { title: Localized; lines: ReadonlyArray<Localized> }) {
  const t = useT();
  return (
    <div>
      <h3>{t(title)}</h3>
      <ul className="plain">
        {lines.map((line) => (
          <li key={line.en}>{t(line)}</li>
        ))}
      </ul>
    </div>
  );
}

export function AboutPage() {
  const t = useT();
  return (
    <>
      <Section id="about" title={pages.about} level={1}>
        <div className="cv-grid">
          <CvColumn title={ui.education} lines={cv.education} />
          <CvColumn title={ui.methods} lines={cv.methods} />
          <CvColumn title={ui.languages} lines={cv.languages} />
        </div>
        <p className="actions print-button">
          <a className="button" href={CV_URL} download="Samuel_Sanjaya_CV.pdf">
            {t(ui.downloadCv)}
          </a>
        </p>
      </Section>
      <Section id="experience" title={sections.experience}>
        {experience.map((entry) => (
          <article key={entry.heading.en} className="entry">
            <h3>{t(entry.heading)}</h3>
            {entry.detail && <p>{t(entry.detail)}</p>}
            {entry.items && (
              <ul>
                {entry.items.map((item) => (
                  <li key={item.en}>{t(item)}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </Section>
      <Section id="awards" title={sections.awards}>
        <ul className="plain">
          {awards.map((award) => (
            <li key={award.en}>{t(award)}</li>
          ))}
        </ul>
      </Section>
      <Section id="software" title={sections.software}>
        {projects.map((project) => (
          <article key={project.id} className="project">
            <h3>{t(project.title)}</h3>
            <p className="muted">{t(project.status)}</p>
            <p>{t(project.summary)}</p>
            <p>
              <strong>{t(ui.role)}</strong> {t(project.role)}
            </p>
            <p className="actions">
              <ExternalLink
                href={project.href}
                label={`${t(project.title)}, ${t(ui.repository)}`}
              >
                {t(ui.repository)}
              </ExternalLink>
            </p>
          </article>
        ))}
      </Section>
    </>
  );
}

export function NotFoundPage() {
  const t = useT();
  return (
    <Section id="not-found" title={ui.notFound} level={1}>
      <p className="actions">
        <a className="button" href={hrefFor(routePaths.home)}>
          {t(ui.backHome)}
        </a>
      </p>
    </Section>
  );
}
