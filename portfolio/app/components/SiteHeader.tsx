import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./header.module.css";

/** Menu order follows the home headline order. Paths are proposed until the pages exist. */
export const LINKS = [
  { href: "/about", label: "About Me" },
  { href: "/career", label: "Career" },
  { href: "/travels", label: "Travels" },
  { href: "/pursuits", label: "Intellectual Pursuits" },
  { href: "/projects", label: "Projects" },
];

/**
 * Name on the left, hamburger on the right. `shown` hides it until the visitor
 * scrolls (home); other pages leave it on. `tools` sit beside the hamburger.
 */
export default function SiteHeader({ shown = true, tools }: { shown?: boolean; tools?: ReactNode }) {
  return (
    <header className={styles.nav} data-shown={shown}>
      <Link href="/" className={styles.brand}>
        Fauzaan
      </Link>
      <div className={styles.tools}>
        {tools}
        <button type="button" className={styles.burger} popoverTarget="site-menu" aria-label="Menu">
          <span className={styles.bar} />
          <span className={styles.bar} />
        </button>
      </div>
      {/* Native popover: Escape, outside click and the top layer come for free. */}
      <nav id="site-menu" popover="auto" className={styles.menu} aria-label="Main">
        <ul className={styles.menuList}>
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
