
import { useState } from "react";
import type { RefObject } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  LogOut,
  LoaderCircle,
  Menu,
} from "lucide-react";

import { useAuth } from "../../../hooks/useAuth";
import styles from "./Header.module.scss";

type HeaderProps = {
  sidebarOpen: boolean;
  onMenuClick: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
};

/**
 * Displays the shared Walo header.
 *
 * Keeps the mobile navigation and account menu
 * available on every logged-in page.
 */
export default function Header({
  sidebarOpen,
  onMenuClick,
  menuButtonRef,
}: HeaderProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const initial =
    user?.username?.charAt(0).toUpperCase() || "W";

  /**
   * Signs out through the existing auth provider.
   */
  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      await logout();
      setMenuOpen(false);
      navigate("/login", { replace: true });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to sign out. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.headerLeft}>
          <button
            ref={menuButtonRef}
            type="button"
            className={styles.mobileMenuButton}
            onClick={onMenuClick}
            aria-label="Open navigation"
            aria-controls="dashboard-sidebar"
            aria-expanded={sidebarOpen}
          >
            <Menu size={23} aria-hidden="true" />
          </button>

          <span className={styles.workspaceLabel}>
            Workspace
          </span>
        </div>

        <div
          className={styles.account}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setMenuOpen(false);
              document
                .getElementById("account-trigger")
                ?.focus();
            }
          }}
          onBlur={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              setMenuOpen(false);
            }
          }}
        >
          <button
            id="account-trigger"
            type="button"
            className={styles.accountButton}
            aria-label="Account options"
            aria-expanded={menuOpen}
            aria-controls={
              menuOpen ? "account-dropdown" : undefined
            }
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className={styles.avatar} aria-hidden="true">
              {initial}
            </span>

            <span className={styles.accountDetails}>
              <span className={styles.businessName}>
                {user?.businessName || "My business"}
              </span>
              <span className={styles.role}>
                {user?.role}
              </span>
            </span>

            <ChevronDown
              size={16}
              aria-hidden="true"
              className={`${styles.chevron} ${
                menuOpen ? styles.chevronOpen : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div
              id="account-dropdown"
              className={styles.dropdown}
            >
              <div className={styles.dropdownHeading}>
                <strong>{user?.username}</strong>
                <span>{user?.email}</span>
              </div>

              <div className={styles.divider} />

              <button
                type="button"
                className={styles.logoutButton}
                onClick={() => void handleLogout()}
                disabled={loggingOut}
              >
                {loggingOut ? (
                  <LoaderCircle
                    size={18}
                    className={styles.spinner}
                    aria-hidden="true"
                  />
                ) : (
                  <LogOut size={18} aria-hidden="true" />
                )}

                {loggingOut ? "Signing out..." : "Sign out"}
              </button>

              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
