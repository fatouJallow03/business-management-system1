
import type { SummaryCardsProps } from "../../../../types/product";
import styles from "./SummaryCards.module.scss";

/**
 * Reusable card for displaying business statistics.
 * Used for inventory, orders and dashboard information.
 */
export default function SummaryCards({
  title,
  value,
  icon,
  description,
}: SummaryCardsProps) {
  return (
    <article className={styles.summaryCard}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>

        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>

      <p className={styles.value}>{value}</p>

      {description && (
        <p className={styles.description}>
          {description}
        </p>
      )}
    </article>
  );
}
