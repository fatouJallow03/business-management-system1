
import type { ReactNode } from "react";

/**
 * A product belonging to one Walo business.
 * PostgreSQL numeric columns may arrive as strings.
 */
export type Product = {
  id: string;
  business_id: string;
  name: string;
  image_url: string | null;
  unit_id: string;
  quantity: number | string;
  low_stock_threshold: number | string;
  created_at: string;
};

export type Unit = {
  id: string;
  name: string;
  symbol: string;
};

export type CreateProductInput = {
  name: string;
  image_url: string | null;
  unit_id: string;
  quantity: number;
  low_stock_threshold: number;
};

export type UpdateProductInput = Omit<
  CreateProductInput,
  "quantity"
>;

export type ProductCardProps = {
  product: Product;
};

export type SummaryCardsProps = {
  title: string;
  value: number | string;
  icon?: ReactNode;
  description?: string;
};
