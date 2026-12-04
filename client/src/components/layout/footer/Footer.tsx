
import { Link } from "react-router-dom";

import Logo from "../../ui/Logo/Logo";
import styles from "./Footer.module.scss";

/**
 * Displays the footer for authenticated Walo pages.
 * Keeps navigation inside the business workspace.
 */
export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.brand}>
          <Logo
            variant="light"
            size="md"
            to="/dashboard"
          />

          <p>
            Your business, made simple.
            <br />
            Built for businesses that grow.
          </p>
        </div>

        <nav
          className={styles.links}
          aria-label="Footer navigation"
        >
          <Link to="/dashboard">Dashboard</Link>
        </nav>
      </div>

      <div className={styles.bottom}>
        <p>
          © {new Date().getFullYear()} Walo.
          All rights reserved.
        </p>
      </div>
    </footer>
  );
}
