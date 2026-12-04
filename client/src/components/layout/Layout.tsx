
import { useEffect, useRef, useState } from "react";
import { Outlet } from "react-router-dom";

import Footer from "./footer/Footer";
import Header from "./header/Header";
import Sidebar from "./Sidebar";

import styles from "./Layout.module.scss";

/**
 * Shared layout for authenticated Walo pages.
 *
 * Displays the header, sidebar, main content and footer.
 * Handles opening and closing the sidebar on mobile.
 */
export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  /**
   * Closes the sidebar and returns focus
   * to the mobile menu button.
   */
  const closeSidebar = () => {
    setSidebarOpen(false);
    menuButtonRef.current?.focus();
  };

  /**
   * Listens for Escape when the sidebar is open.
   * Removes the listener when it closes.
   */
  useEffect(() => {
    if (!sidebarOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeSidebar();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen]);

  return (
    <div className={styles.layout}>
      {/* MOBILE BACKDROP */}

      {sidebarOpen && (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Close navigation"
          onClick={closeSidebar}
        />
      )}

      {/* DASHBOARD SIDEBAR */}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

      {/* MAIN WORKSPACE */}

      <div className={styles.workspace}>
        <Header
          sidebarOpen={sidebarOpen}
          onMenuClick={() => setSidebarOpen(true)}
          menuButtonRef={menuButtonRef}
        />

        <main
          id="main-content"
          className={styles.main}
        >
          <Outlet />
        </main>

        <Footer />
      </div>
    </div>
  );
}
