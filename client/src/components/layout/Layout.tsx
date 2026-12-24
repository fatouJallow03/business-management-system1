
import { useEffect, useRef, useState } from "react";
import { Outlet } from "react-router-dom";

import Header from "./header/Header";
import Sidebar from "./Sidebar";

import styles from "./Layout.module.scss";

/**
 * Shared layout for logged-in Walo users.
 *
 * Displays the sidebar, header and page content.
 * Also handles the mobile navigation menu.
 */
export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  /**
   * Closes the mobile sidebar and returns
   * keyboard focus to the menu button.
   */
  const closeSidebar = () => {
    setSidebarOpen(false);
    menuButtonRef.current?.focus();
  };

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
      {sidebarOpen && (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Close navigation"
          onClick={closeSidebar}
        />
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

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
      </div>
    </div>
  );
}
