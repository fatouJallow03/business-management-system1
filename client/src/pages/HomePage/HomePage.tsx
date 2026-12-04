
import {
  Package,
  AlertTriangle,
  ClipboardList,
  UtensilsCrossed,
} from "lucide-react";

import SummaryCards from "../../components/ui/cards/summary_cards/Summary-cards";

import styles from "./HomePage.module.scss";

/**
 * Displays the main business dashboard.
 * Real statistics will be connected to the API later.
 */
export default function HomePage() {
  const stats = [
    {
      title: "Total Products",
      value: "—",
      icon: <Package size={22} />,
      description: "Products in your inventory",
    },
    {
      title: "Low Stock",
      value: "—",
      icon: <AlertTriangle size={22} />,
      description: "Products needing attention",
    },
    {
      title: "Active Orders",
      value: "—",
      icon: <ClipboardList size={22} />,
      description: "Orders being processed",
    },
    {
      title: "Menu Items",
      value: "—",
      icon: <UtensilsCrossed size={22} />,
      description: "Items on your menu",
    },
  ];

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <h1>Dashboard Overview</h1>
        <p>
          Welcome to Walo. Manage your business
          from one place.
        </p>
      </div>

      <section
        className={styles.statsGrid}
        aria-label="Business statistics"
      >
        {stats.map((stat) => (
          <SummaryCards
            key={stat.title}
            {...stat}
          />
        ))}
      </section>

      <section className={styles.contentGrid}>
        <article className={styles.panel}>
          <h2>Recent Activity</h2>

          <div className={styles.emptyState}>
            <p>
              Your recent business activity
              will appear here.
            </p>
          </div>
        </article>

        <article className={styles.panel}>
          <h2>Inventory Alerts</h2>

          <div className={styles.emptyState}>
            <p>
              Low-stock products will
              appear here.
            </p>
          </div>
        </article>
      </section>
    </div>
  );
}
