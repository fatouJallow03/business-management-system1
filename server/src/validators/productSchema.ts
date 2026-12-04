
import { z } from "zod";

/**
 * Validates product information before saving it.
 * The business ID always comes from the user's session.
 */
export const createProductSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    image_url: z.url().nullable().default(null),
    unit_id: z.uuid(),
    quantity: z.number().finite().min(0),
    low_stock_threshold: z.number().finite().min(0),
  })
  .strict();

/**
 * Allows editing product details, but not stock quantity.
 * Quantity changes will be handled by stock movements.
 */
export const updateProductSchema = createProductSchema
  .omit({ quantity: true })
  .partial()
  .strict();

export type CreateProductInput = z.infer<
  typeof createProductSchema
>;

export type UpdateProductInput = z.infer<
  typeof updateProductSchema
>;
