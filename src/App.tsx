import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import type { Lang, Localized } from "./content/i18n";
import {
  awards,
  cv,
  experience,
  navigation,
  profile,
  projects,
  publications,
  researchFigures,
  sections,
  STATUS,
  ui,
  type FlowBox,
  type Publication,
} from "./content/site";
import { HashDemo } from "./demo/HashDemo";
import { useLang, useT } from "./i18n/LanguageProvider";
import { useReveal } from "./motion/useReveal";

// The public CV (no phone number), built from the LaTeX source and copied to public/cv/.
const CV_URL = `${import.meta.env.BASE_URL}cv/Samuel_Sanjaya_CV.pdf`;

function ExternalLink({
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

function LanguageSwitch() {
  const { lang, setLang } = useLang();
  const t = useT();
  const options: ReadonlyArray<[Lang, string]> = [
    ["en", "EN"],
    ["ja", "日本語"],
  ];
  return (
    <div className="lang-switch" role="group" aria-label={t(ui.language)}>
      {options.map(([code, text]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function SiteHeader() {
  const t = useT();
  return (
    <header className="site-header">
      <div className="header-utility">
        <LanguageSwitch />
      </div>
      <div className="header-row">
        <p className="header-name">{profile.name}</p>
        <p className="header-role">{t(profile.role)}</p>
        <p className="header-role">{t(profile.location)}</p>
        <nav className="header-nav" aria-label={t(ui.navLabel)}>
          {navigation.map(({ id, label }) => (
            <a key={id} href={`#${id}`}>
              {t(label)}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

// Each word (English) or phrase (Japanese, split after 、) rises from behind its own mask.
function Headline({ text }: { text: string }) {
  const { lang } = useLang();
  const parts = lang === "ja" ? text.split(/(?<=、)/) : text.split(" ");
  return (
    <h1 aria-label={text}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {lang === "en" && i > 0 && " "}
          <span className="hl" style={{ "--i": i } as CSSProperties}>
            <span>{part}</span>
          </span>
        </Fragment>
      ))}
    </h1>
  );
}

function Hero() {
  const t = useT();
  const published = publications.find((p) => p.id === "icbc-2025");
  const working = publications.find((p) => p.id === "css-2026");
  const doi = published?.links[0];
  return (
    <section className="hero" aria-label={profile.name}>
      <div className="hero-copy">
        <Headline text={t(profile.headline)} />
        <p className="lead">{t(profile.thesis)}</p>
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
          <a className="block block--working" href={`#${working.id}`}>
            <span className="block-top">
              <span>02</span>
              <span>{t(STATUS[working.status].label)}</span>
            </span>
            <span className="block-title block-title--small">{t(working.title)}</span>
          </a>
        )}
      </div>
      <div className="hero-strip">
        <p>
          <strong>{t(sections.research)}</strong>
          <span>{t(cv.methods[1])}</span>
        </p>
        <p>
          <strong>{t(ui.methods)}</strong>
          <span>{t(cv.methods[2])}</span>
        </p>
        <p>
          <strong>{t(sections.software)}</strong>
          <span>{projects.map((p) => t(p.title)).join(", ")}</span>
        </p>
        <p className="hero-strip-end">
          <strong>{t(profile.affiliation)}</strong>
          <span>{t(profile.program)}</span>
        </p>
      </div>
    </section>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: keyof typeof sections;
  title: Localized;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`} data-reveal>
      <h2 id={`${id}-title`}>{t(title)}</h2>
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

function Research() {
  const t = useT();
  const { resolver, pipeline, results, problem } = researchFigures;
  return (
    <Section id="research" title={sections.research}>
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
      <HashDemo />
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

export function App() {
  const t = useT();
  useReveal();

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t(ui.skip)}
      </a>
      <div className="page">
        <SiteHeader />
        <main id="main-content" tabIndex={-1}>
          <Hero />
          <Research />
          <Section id="publications" title={sections.publications}>
            {publications.map((pub) => (
              <PublicationEntry key={pub.id} pub={pub} />
            ))}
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
          <Section id="cv" title={sections.cv}>
            <div className="cv-grid">
              <div>
                <h3>{t(ui.education)}</h3>
                <ul className="plain">
                  {cv.education.map((line) => (
                    <li key={line.en}>{t(line)}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>{t(ui.methods)}</h3>
                <ul className="plain">
                  {cv.methods.map((line) => (
                    <li key={line.en}>{t(line)}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>{t(ui.languages)}</h3>
                <ul className="plain">
                  {cv.languages.map((line) => (
                    <li key={line.en}>{t(line)}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="actions print-button">
              <a className="button" href={CV_URL} download="Samuel_Sanjaya_CV.pdf">
                {t(ui.downloadCv)}
              </a>
            </p>
          </Section>
          <Section id="contact" title={sections.contact}>
            <h3>{t(ui.getInTouch)}</h3>
            <p className="lead">{t(ui.contactText)}</p>
            <p className="actions">
              <a className="button" href={`mailto:${profile.email}`}>
                {t(ui.email)}
              </a>
              <ExternalLink href={profile.github} label="GitHub">
                GitHub
              </ExternalLink>
              <ExternalLink href={profile.linkedin} label="LinkedIn">
                LinkedIn
              </ExternalLink>
            </p>
          </Section>
        </main>
        <footer className="site-footer">
          <p>{t(ui.footer)}</p>
        </footer>
      </div>
    </>
  );
}
