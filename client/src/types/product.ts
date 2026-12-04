
import type { ReactNode } from "react";

/**
 * Represents a product belonging to a business.
 */
export type Product = {
  id: string;
  business_id: string;
  name: string;
  image_url: string;
  unit_id: string;
  quantity: number;
  low_stock_threshold: number;
  created_at: string;
};

/**
 * Props used by the product card.
 */
export type ProductCardProps = {
  product: Product;
};

/**
 * Props for a reusable dashboard summary card.
 */
export type SummaryCardsProps = {
  title: string;
  value: number | string;
  icon?: ReactNode;
  description?: string;
};
