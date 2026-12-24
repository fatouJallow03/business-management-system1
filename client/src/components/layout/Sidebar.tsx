
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  UtensilsCrossed,
  ClipboardList,
  ShoppingBasket,
  ChartNoAxesCombined,
  Settings,
  X,
} from "lucide-react";

import Logo from "../ui/Logo/Logo";
import styles from "./Sidebar.module.scss";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

/**
 * Navigation links shared by desktop and mobile.
 *
 * Keeping them in one array makes it easier
 * to update the sidebar later.
 */
const navigation = [
  {
    label: "Overview",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Inventory",
    path: "/inventory",
    icon: Package,
  },
  {
    label: "Menu & Recipes",
    path: "/menu",
    icon: UtensilsCrossed,
  },
  {
    label: "Orders",
    path: "/orders",
    icon: ClipboardList,
  },
  {
    label: "Shopping Lists",
    path: "/shopping-lists",
    icon: ShoppingBasket,
  },
  {
    label: "Reports",
    path: "/reports",
    icon: ChartNoAxesCombined,
  },
  {
    label: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

/**
 * Displays Walo's main navigation.
 *
 * The sidebar is always visible on desktop.
 * On mobile, users can open and close it
 * using the menu buttons.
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
        <Logo
          variant="light"
          size="md"
          to="/dashboard"
        />

        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={22} aria-hidden="true" />
        </button>
      </div>

      <nav
        className={styles.navigation}
        aria-label="Main navigation"
      >
        <p className={styles.sectionTitle}>
          WORKSPACE
        </p>

        {navigation.map(
          ({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onClose}
              className={({ isActive }) =>
                `${styles.navLink} ${
                  isActive ? styles.active : ""
                }`
              }
            >
              <Icon
                size={20}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <span>{label}</span>
            </NavLink>
          )
        )}
      </nav>

      <div className={styles.sidebarBottom}>
        <div
          className={styles.pattern}
          aria-hidden="true"
        />

        <p>
          Your business.
          <br />
          Our future.
        </p>
      </div>
    </aside>
  );
}
