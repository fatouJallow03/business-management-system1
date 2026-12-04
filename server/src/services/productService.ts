
import db from "../db.js";

import type { Product } from "../types/product";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "../validators/productSchema.js";

export type Unit = {
  id: string;
  name: string;
  symbol: string;
};

/**
 * Returns available measurement units.
 */
export async function getUnits(): Promise<Unit[]> {
  const result = await db.query<Unit>(
    "SELECT id, name, symbol FROM units ORDER BY name"
  );

  return result.rows;
}

/**
 * Gets products belonging to one business.
 */
export async function getAllProducts(
  businessId: string
): Promise<Product[]> {
  const result = await db.query<Product>(
    `SELECT * FROM products
     WHERE business_id = $1
     ORDER BY name`,
    [businessId]
  );

  return result.rows;
}

/**
 * Gets one product belonging to the current business.
 */
export async function getProductById(
  id: string,
  businessId: string
): Promise<Product | undefined> {
  const result = await db.query<Product>(
    `SELECT * FROM products
     WHERE id = $1 AND business_id = $2`,
    [id, businessId]
  );

  return result.rows[0];
}

/**
 * Creates a product using the authenticated business ID.
 */
export async function createProduct(
  businessId: string,
  data: CreateProductInput
): Promise<Product> {
  const result = await db.query<Product>(
    `INSERT INTO products (
       business_id,
       name,
       image_url,
       unit_id,
       quantity,
       low_stock_threshold
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      businessId,
      data.name,
      data.image_url,
      data.unit_id,
      data.quantity,
      data.low_stock_threshold,
    ]
  );

  return result.rows[0];
}

/**
 * Updates product details without changing stock quantity.
 *
 * The image URL can be set to null to remove an image.
 */
export async function updateProduct(
  businessId: string,
  id: string,
  data: UpdateProductInput
): Promise<Product | undefined> {
  const result = await db.query<Product>(
    `UPDATE products
     SET name = COALESCE($1, name),
         image_url = CASE
           WHEN $2::boolean THEN $3::text
           ELSE image_url
         END,
         unit_id = COALESCE($4::uuid, unit_id),
         low_stock_threshold = COALESCE(
           $5::numeric,
           low_stock_threshold
         )
     WHERE id = $6 AND business_id = $7
     RETURNING *`,
    [
      data.name ?? null,
      data.image_url !== undefined,
      data.image_url ?? null,
      data.unit_id ?? null,
      data.low_stock_threshold ?? null,
      id,
      businessId,
    ]
  );

  return result.rows[0];
}

/**
 * Deletes a product belonging to the current business.
 */
export async function deleteProduct(
  id: string,
  businessId: string
): Promise<Product | undefined> {
  const result = await db.query<Product>(
    `DELETE FROM products
     WHERE id = $1 AND business_id = $2
     RETURNING *`,
    [id, businessId]
  );

  return result.rows[0];
}
