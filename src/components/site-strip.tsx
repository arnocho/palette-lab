import Link from "next/link";
import styles from "./site-strip.module.css";

type Props = {
  /** The one link on the right: About on the home page, Home on /about. */
  link: { href: "/" | "/about"; label: string };
  className?: string;
};

/** The white strip of the look: the name on the left, one link on the right. */
export function SiteStrip({ link, className }: Props) {
  return (
    <header className={className ? `${styles.strip} ${className}` : styles.strip}>
      <span className={styles.name}>palette-lab</span>
      <Link href={link.href} className={styles.link}>
        {link.label}
      </Link>
    </header>
  );
}
