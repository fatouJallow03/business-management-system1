
import { useCallback, useEffect, useState } from "react";
import {
  Package,
  AlertTriangle,
  ClipboardList,
  UtensilsCrossed,
  RefreshCw,
} from "lucide-react";

import SummaryCards from "../../components/ui/cards/summary_cards/Summary-cards";
import { getProducts } from "../../api/products";
import type { Product } from "../../types/product";

import styles from "./HomePage.module.scss";

/**
 * Displays the main dashboard for the logged-in business.
 *
 * Loads inventory from the API and shows stock alerts.
 * Orders and menu statistics will be connected later.
 */
export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  /**
   * Reloads inventory when the user requests fresh data.
   */
 const refreshInventory = useCallback(() => {
  setLoading(true);
  setError(null);
  setReloadKey((previous) => previous + 1);
}, []);

  /**
   * Loads products when the dashboard opens or refreshes.
   * Cancels the request when the component unmounts.
   */
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadInventory() {
      try {
        const data = await getProducts(controller.signal);

        if (!active) return;

        setProducts(data);
        setError(null);
      } catch (error) {
        if (!active) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load inventory."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    // Run state updates from the async request lifecycle.
    // Avoid synchronous setState inside the effect body.
    void loadInventory();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const outOfStock = products.filter(
    (product) => Number(product.quantity) <= 0
  );

  const lowStock = products.filter(
    (product) =>
      Number(product.quantity) > 0 &&
      Number(product.quantity) <=
        Number(product.low_stock_threshold)
  );

  const stockAlerts = [...outOfStock, ...lowStock];

  const inventoryValue = loading || error ? "—" : products.length;
  const lowStockValue = loading || error ? "—" : lowStock.length;

  const stats = [
    {
      title: "Total Products",
      value: inventoryValue,
      icon: <Package size={22} />,
      description: "Products in your inventory",
    },
    {
      title: "Low Stock",
      value: lowStockValue,
      icon: <AlertTriangle size={22} />,
      description: "Products running low",
    },
    {
      title: "Active Orders",
      value: "—",
      icon: <ClipboardList size={22} />,
      description: "Order tracking coming soon",
    },
    {
      title: "Menu Items",
      value: "—",
      icon: <UtensilsCrossed size={22} />,
      description: "Menu statistics coming soon",
    },
  ];

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <div>
          <h1>Dashboard Overview</h1>
          <p>
            Welcome to Walo. Manage your business
            from one place.
          </p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={refreshInventory}
          disabled={loading}
        >
          <RefreshCw size={17} aria-hidden="true" />
          Refresh inventory
        </button>
      </div>

      {error && (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <button type="button" onClick={refreshInventory}>
            Try again
          </button>
        </div>
      )}

      <section
        className={styles.statsGrid}
        aria-label="Business statistics"
        aria-busy={loading}
      >
        {stats.map((stat) => (
          <SummaryCards key={stat.title} {...stat} />
        ))}
      </section>

      <section className={styles.contentGrid}>
        <article className={styles.panel}>
          <h2>Recent Activity</h2>

          <div className={styles.emptyState}>
            <p>
              Stock movement history will appear here
              when we implement inventory transactions.
            </p>
          </div>
        </article>

        <article className={styles.panel}>
          <h2>Inventory Alerts</h2>

          <div
            className={styles.alertContent}
            aria-live="polite"
            aria-busy={loading}
          >
            {loading ? (
              <p>Loading inventory...</p>
            ) : error ? (
              <p>Inventory alerts are unavailable.</p>
            ) : stockAlerts.length === 0 ? (
              <p>No low-stock or out-of-stock products.</p>
            ) : (
              <>
                <p className={styles.alertSummary}>
                  {outOfStock.length} out of stock ·{" "}
                  {lowStock.length} running low
                </p>

                <ul className={styles.alertList}>
                  {stockAlerts.map((product) => {
                    const quantity = Number(product.quantity);
                    const isOutOfStock = quantity <= 0;

                    return (
                      <li
                        key={product.id}
                        className={styles.alertItem}
                      >
                        <div>
                          <strong>{product.name}</strong>
                          <span>
                            {quantity} remaining
                          </span>
                        </div>

                        <span
                          className={
                            isOutOfStock
                              ? styles.outOfStock
                              : styles.lowStock
                          }
                        >
                          {isOutOfStock
                            ? "Out of stock"
                            : "Low stock"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
