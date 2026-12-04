
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  UtensilsCrossed,
  ClipboardList,
  BarChart3,
  Settings,
  X,
} from "lucide-react";

import Logo from "../ui/Logo/Logo";
import styles from "./Sidebar.module.scss";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

// Navigation pages we will build during Phase 2.
const navigation = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "Inventory", path: "/inventory", icon: Package },
  { label: "Menu & Recipes", path: "/menu", icon: UtensilsCrossed },
  { label: "Orders", path: "/orders", icon: ClipboardList },
  { label: "Reports", path: "/reports", icon: BarChart3 },
  { label: "Settings", path: "/settings", icon: Settings },
];

/**
 * Displays the main dashboard navigation.
 * On mobile, the sidebar can open and close.
 */
export default function Sidebar({
  isOpen,
  onClose,
}: SidebarProps) {
  return (
    <aside
      id="dashboard-sidebar"
      className={`${styles.sidebar} ${
        isOpen ? styles.open : ""
      }`}
      aria-label="Dashboard sidebar"
    >
      <div className={styles.brand}>
        <Logo variant="dark" size="md" to="/" />

        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={22} />
        </button>
      </div>

      <nav className={styles.navigation} aria-label="Main navigation">
        <p className={styles.sectionTitle}>WORKSPACE</p>

        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            onClick={onClose}
            className={({ isActive }) =>
              `${styles.navLink} ${
                isActive ? styles.active : ""
              }`
            }
          >
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
