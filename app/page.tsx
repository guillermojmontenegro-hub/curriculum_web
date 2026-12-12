import Image from "next/image";
import { LocalTime } from "@/components/local-time";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { ExpertiseExplorer } from "@/components/expertise-explorer";
import { getAllArticlesMeta } from "@/lib/articles";
import { formatArticleDate } from "@/lib/formatters";
import { getLocale, withLocale } from "@/lib/i18n";
import { getProfile } from "@/lib/profile";

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ lang?: string }>;
}) {
  const locale = getLocale((await searchParams)?.lang);
  const es = locale === "es";
  const p = getProfile(locale);
  const articles = getAllArticlesMeta();
  const t = (spanish: string, english: string) => (es ? spanish : english);
  const groups = [
    {
      title: "AI Engineering",
      description: t(
        "Con AIDZero pruebo cómo conectar agentes con herramientas a través de MCP. También trabajo con modelos locales y ajustes de modelos mediante LoRA.",
        "With AIDZero I experiment with connecting agents to tools via MCP. I also work with local models and fine-tuning with LoRA.",
      ),
      tools: [
        "Python",
        "LLMs",
        "MCP",
        "Agent Skills",
        "LangChain",
        "Langflow",
        "Langfuse",
        "Ollama",
        "PyTorch",
        "LoRA",
        "Codex",
        "Claude Code",
      ],
    },
    {
      title: "Mobile",
      description: t(
        "Desarrollo aplicaciones nativas para Android e iOS. Trabajo tanto en las interfaces como en el almacenamiento local y la conexión con servicios web.",
        "I build native Android and iOS apps, from the interface to local storage and web service integration.",
      ),
      tools: [
        "Kotlin",
        "Java",
        "Jetpack Compose",
        "MVVM",
        "Room",
        "Hilt",
        "Coroutines",
        "Flow",
        "Swift",
        "Objective-C",
        "UIKit",
        "SwiftUI",
      ],
    },
    {
      title: "Web & Backend",
      description: t(
        "Conecto la interfaz con lo que pasa detrás. Desarrollo web con React, Next.js y TypeScript, y servicios con Java y Python para productos y aplicaciones empresariales.",
        "I connect the interface with what happens behind it. Web development with React, Next.js and TypeScript, and Java and Python services for products and business applications.",
      ),
      tools: [
        "React",
        "Next.js",
        "TypeScript",
        "JavaScript",
        "Java",
        "Python",
        "FastAPI",
        "REST APIs",
        "SQLite",
        "Docker",
        "CI/CD",
      ],
    },
    {
      title: t("Automatización", "Automation"),
      description: t(
        "Uno procesos, APIs y herramientas para resolver tareas operativas. Uso Power Automate, n8n y Python, e integro IA cuando aporta valor al flujo de trabajo.",
        "I connect processes, APIs and tools to solve operational tasks. I use Power Automate, n8n and Python, integrating AI where it adds value to the workflow.",
      ),
      tools: [
        "Power Automate",
        "n8n",
        "Python",
        "REST APIs",
        "Azure",
        "GCP",
        "Vertex AI",
        "Tool Calling",
      ],
    },
  ];
  return (
    <main id="inicio" className="page-shell portfolio-shell">
      <SiteHeader locale={locale} />
      <section className="folio-hero" aria-labelledby="intro-title">
        <div className="city-print" aria-hidden="true" />
        <div className="folio-container">
          <p className="hero-role">
            {t("Ingeniero de software", "Software engineer")}
          </p>
          <h1 id="intro-title">
            Guillermo
            <br />
            Montenegro<span>.</span>
          </h1>
          <p className="folio-intro">
            {t(
              "Desde 2010 desarrollo aplicaciones móviles y web. Hoy también trabajo con agentes de IA y automatización.",
              "I’ve been building mobile and web apps since 2010. These days I also work with AI agents and automation.",
            )}
          </p>
          <div className="folio-actions">
            <a className="folio-button" href="#contacto">
              {t("Hablemos", "Let’s talk")}
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M5 19 19 5M5 5h14v14" />
              </svg>
            </a>
            <a
              className="folio-download"
              href={`/assets/guillermo-montenegro-cv-${locale}.pdf`}
              download
            >
              {t("Descargar CV", "Download CV")}
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
              </svg>
            </a>
          </div>
          <p className="local-time">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="2.6" />
            </svg>
            Buenos Aires, Argentina <LocalTime />
          </p>
        </div>
      </section>

      <section id="proyectos" className="folio-container folio-section">
        <div className="folio-section-heading reveal">
          <h2>{t("Proyectos", "Projects")}</h2>
          <a
            href={p.contact.github}
            className="folio-text-link"
            target="_blank"
            rel="noreferrer"
          >
            {t("Ver GitHub", "View GitHub")} ↗
          </a>
        </div>
        <div className="folio-work-grid">
          <a
            className="work-feature reveal"
            href="https://github.com/guillermojmontenegro-hub/AIDZero"
            target="_blank"
            rel="noreferrer"
          >
            <div className="agent-diagram" aria-hidden="true">
              <span className="diagram-input">prompt</span>
              <span className="diagram-connector" />
              <strong>
                AID<span>Zero</span>
                <small>AGENT RUNTIME</small>
              </strong>
              <div className="diagram-outputs">
                <span>LLM</span>
                <span>TOOLS</span>
                <span>MCP</span>
              </div>
            </div>
            <div className="work-caption">
              <p className="eyebrow">
                {t("Proyecto personal / Python", "Personal project / Python")}
              </p>
              <h3>
                AIDZero <span aria-hidden="true">↗</span>
              </h3>
              <p>
                {t(
                  "Un runtime modular para agentes LLM. Herramientas locales, adaptadores de modelos, perfiles de agente y un gateway MCP para experimentar con automatización y orquestación.",
                  "A modular runtime for LLM agents. Local tools, model adapters, agent profiles and an MCP gateway for experimenting with automation and orchestration.",
                )}
              </p>
            </div>
          </a>
          <article className="work-corporate reveal">
            <p className="eyebrow">
              {t("Experiencia corporativa", "Corporate experience")}
            </p>
            <h3>Mobile Computing</h3>
            <p>
              {t(
                "Durante casi doce años trabajé en aplicaciones y servicios para estos clientes.",
                "For nearly twelve years I worked on apps and services for these clients.",
              )}
            </p>
            <ul className="client-ledger">
              <li>
                <strong>Walmart · HSBC · Samsung</strong>
                <span>Android</span>
              </li>
              <li>
                <strong>Bagó · Banelco/Prisma</strong>
                <span>Android / iOS</span>
              </li>
              <li>
                <strong>AB InBev</strong>
                <span>Android / Java</span>
              </li>
              <li>
                <strong>Sociedad Rural Argentina</strong>
                <span>React / Java</span>
              </li>
            </ul>
            <a className="folio-text-link" href="#experiencia">
              {t("Ver el recorrido", "Explore my background")} ↓
            </a>
          </article>
        </div>
      </section>

      <section id="skills" className="expertise-section">
        <div className="folio-container folio-section">
          <div className="folio-section-heading reveal">
            <h2>{t("Tecnologías", "Skills")}</h2>
          </div>
          <ExpertiseExplorer
            groups={groups}
            label={t("Explorar especialidades", "Explore expertise")}
          />
        </div>
      </section>

      <section
        id="experiencia"
        className="folio-container folio-section journey-section"
      >
        <div className="journey-heading reveal">
          <Image
            className="journey-photo"
            src="/assets/guillermo-montenegro.jpg"
            width={108}
            height={108}
            alt={p.name}
          />
          <h2>{t("Experiencia", "Experience")}</h2>
          <p>
            {t(
              "Empecé en control de calidad industrial. En 2010 pasé al desarrollo de software y más adelante fundé el área de I+D de Mobile Computing, que dirigí durante cuatro años.",
              "I started in industrial quality control. In 2010 I moved into software development and later founded the R&D team at Mobile Computing, which I led for four years.",
            )}
          </p>
          <a
            href={`/assets/guillermo-montenegro-cv-${locale}.pdf`}
            download
            className="folio-text-link"
          >
            {t("El CV completo", "The full CV")} ↓
          </a>
        </div>
        <div className="journey-list">
          {p.experience.map((item, index) => (
            <details
              key={item.company}
              className="journey-entry reveal"
              open={index === 0}
            >
              <summary>
                <span className="journey-period">{item.period}</span>
                <span>
                  <h3>{item.company}</h3>
                  <span className="journey-role">{item.role}</span>
                </span>
                <span className="journey-toggle" aria-hidden="true">
                  +
                </span>
              </summary>
              <ul>
                {item.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>

      <section className="folio-container folio-section notes-section">
        <div className="folio-section-heading reveal">
          <h2>{t("Últimos artículos", "Latest articles")}</h2>
          <Link
            className="folio-text-link"
            href={withLocale("/articulos", locale)}
          >
            {t(
              `Explorar los ${articles.length} artículos`,
              `Explore all ${articles.length} articles`,
            )}{" "}
            ↗
          </Link>
        </div>
        <div className="folio-notes">
          {articles.slice(0, 3).map((a) => (
            <Link
              className="folio-note reveal"
              key={a.slug}
              href={withLocale(`/articulos/${a.slug}`, locale)}
            >
              <div className="note-cover">
                <Image
                  className="note-thumbnail"
                  src={`/api/article-preview/${a.slug}?variant=thumb`}
                  alt=""
                  width={220}
                  height={138}
                  unoptimized
                />
              </div>
              <div>
                <p className="eyebrow">
                  {a.tags.length > 0 && a.tags.slice(0, 2).join(" / ") + " · "}
                  {formatArticleDate(a.date, locale)}
                </p>
                <h3>{a.title}</h3>
                <p>{a.description}</p>
              </div>
              <span className="note-arrow" aria-hidden="true">
                ↗
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="folio-container folio-credentials reveal">
        <div>
          <p className="eyebrow">{t("Formación", "Education")}</p>
          {p.education.map((e) => (
            <p key={e.title}>
              <strong>{e.title}</strong>
              <br />
              <span>
                {e.institution} · {e.period}
              </span>
            </p>
          ))}
        </div>
        <div>
          <p className="eyebrow">{t("Idiomas", "Languages")}</p>
          {p.languages.map((l) => (
            <p key={l.name}>
              <strong>{l.name}</strong> <span>— {l.level}</span>
            </p>
          ))}
        </div>
      </section>

      <footer id="contacto" className="folio-contact">
        <div className="folio-container reveal">
          <p className="eyebrow">
            {t("Disponible para nuevos proyectos", "Open to new projects")}
          </p>
          <h2>{t("¿Hablamos?", "Let’s talk.")}</h2>
          <a className="contact-email" href={`mailto:${p.contact.email}`}>
            {p.contact.email}
            <span aria-hidden="true">↗</span>
          </a>
          <div className="contact-bottom">
            <span>
              Guillermo J. Montenegro
              <br />
              {p.headline}
            </span>
            <div>
              <a href={p.contact.linkedin} target="_blank" rel="noreferrer">
                LinkedIn ↗
              </a>
              <a href={p.contact.github} target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
              <a
                href={`https://wa.me/${p.contact.whatsapp?.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp ↗
              </a>
              {p.contact.telegram && (
                <a
                  href={`https://t.me/${p.contact.telegram}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Telegram ↗
                </a>
              )}
            </div>
            <a href="#inicio">{t("Volver arriba", "Back to top")} ↑</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
