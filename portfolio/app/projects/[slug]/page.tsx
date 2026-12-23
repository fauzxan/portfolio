import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import SiteHeader from "../../components/SiteHeader";
import Media from "../Media";
import Pager, { HeroMorph, NextProject } from "../Pager";
import { bySlug, PROJECTS, type Project } from "../projects";
import { SLIDE } from "../slide";
import styles from "../projects.module.css";
import "../transitions.css";

/** The pager needs the start slide high in the tree, so this route renders per URL (all four are static). */
export const instant = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = PROJECTS[bySlug(slug)];
  return p ? { title: `${p.name} · Projects · Fauzaan`, description: p.oneLiner } : {};
}

function Article({ project: p, index }: { project: Project; index: number }) {
  return (
    <article className={styles.article} aria-labelledby={`${p.slug}-title`}>
      <Link href="/projects" transitionTypes={["nav-back"]} className={styles.back}>
        <span aria-hidden="true">←</span> All projects
      </Link>
      <p className={styles.eyebrow}>
        {p.name}
        <span aria-hidden="true"> · </span>
        {p.kind}
      </p>
      <h2 id={`${p.slug}-title`} className={styles.headline}>
        {p.oneLiner}
      </h2>
      {p.links.length > 0 && (
        <div className={styles.actions}>
          {p.links.map((l, k) => (
            <a key={l.url} href={l.url} className={styles.pill} data-primary={k === 0} target="_blank" rel="noopener noreferrer">
              {l.label}
              <span className={styles.srOnly}> (opens in a new tab)</span>
            </a>
          ))}
        </div>
      )}
      <HeroMorph index={index} slug={p.slug}>
        <Media project={p} hero />
      </HeroMorph>
      <p className={styles.summary}>{p.summary}</p>
      {p.sections.map((s) => (
        <section key={s.heading} className={styles.row}>
          <h3 className={styles.rowHead}>{s.heading}</h3>
          <p className={styles.rowBody}>{s.body}</p>
        </section>
      ))}
      {p.highlights.length > 0 && (
        <section className={styles.row}>
          <h3 className={styles.rowHead}>What I built</h3>
          <ul className={styles.highlights}>
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </section>
      )}
      {p.stack.length > 0 && (
        <section className={styles.row}>
          <h3 className={styles.rowHead}>Built with</h3>
          <ul className={styles.chips}>
            {p.stack.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}
      <NextProject index={index} />
    </article>
  );
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const start = bySlug(slug);
  if (start < 0) notFound();
  const entries = PROJECTS.map((p) => ({ slug: p.slug, name: p.name }));

  return (
    <main className={styles.detail}>
      <SiteHeader />
      <h1 className={styles.srOnly}>Projects</h1>
      <ViewTransition enter={SLIDE} exit={SLIDE} default="none">
        <div className={styles.detailStage}>
          <Pager entries={entries} start={start}>
            {PROJECTS.map((p, i) => (
              <Article key={p.slug} project={p} index={i} />
            ))}
          </Pager>
        </div>
      </ViewTransition>
    </main>
  );
}
