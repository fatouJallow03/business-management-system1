
import type { Request, Response } from "express";

import * as productService from "../services/productService.js";
import {
  createProductSchema,
  updateProductSchema,
} from "../validators/productSchema.js";

type AuthRequest = Request & {
  user?: {
    businessId: string;
  };
};

/**
 * Sends a consistent error response for database failures.
 */
function handleDatabaseError(
  error: unknown,
  res: Response
): void {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error
      ? error.code
      : undefined;

  if (code === "23503") {
    res.status(409).json({
      error:
        "This operation references a missing or linked record.",
    });
    return;
  }

  res.status(500).json({
    error: "Unable to complete the product operation.",
  });
}

/**
 * Returns the global measurement units.
 */
export async function getUnits(
  _req: AuthRequest,
  res: Response
) {
  try {
    const units = await productService.getUnits();
    return res.status(200).json(units);
  } catch (error) {
    handleDatabaseError(error, res);
  }
}

/**
 * Returns products for the authenticated business.
 */
export async function getProducts(
  req: AuthRequest,
  res: Response
) {
  if (!req.user?.businessId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const products = await productService.getAllProducts(
      req.user.businessId
    );

    return res.status(200).json(products);
  } catch (error) {
    handleDatabaseError(error, res);
  }
}

/**
 * Returns a single product from the current business.
 */
export async function getProduct(
  req: AuthRequest,
  res: Response
) {
  if (!req.user?.businessId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const product = await productService.getProductById(
      String(req.params.id),
      req.user.businessId
    );

    if (!product) {
      return res.status(404).json({
        error: "Product not found.",
      });
    }

    return res.status(200).json(product);
  } catch (error) {
    handleDatabaseError(error, res);
  }
}

/**
 * Validates and creates a product.
 * The client cannot choose a different business ID.
 */
export async function createProduct(
  req: AuthRequest,
  res: Response
) {
  if (!req.user?.businessId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const parsed = createProductSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid product information.",
      details: parsed.error.flatten(),
    });
  }

  try {
    const product = await productService.createProduct(
      req.user.businessId,
      parsed.data
    );

    return res.status(201).json(product);
  } catch (error) {
    handleDatabaseError(error, res);
  }
}

/**
 * Updates a product without allowing direct quantity changes.
 */
export async function updateProduct(
  req: AuthRequest,
  res: Response
) {
  if (!req.user?.businessId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const parsed = updateProductSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid product information.",
      details: parsed.error.flatten(),
    });
  }

  try {
    const product = await productService.updateProduct(
      req.user.businessId,
      String(req.params.id),
      parsed.data
    );

    if (!product) {
      return res.status(404).json({
        error: "Product not found.",
      });
    }

    return res.status(200).json(product);
  } catch (error) {
    handleDatabaseError(error, res);
  }
}

/**
 * Deletes a product only from the authenticated business.
 */
export async function deleteProduct(
  req: AuthRequest,
  res: Response
) {
  if (!req.user?.businessId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const product = await productService.deleteProduct(
      String(req.params.id),
      req.user.businessId
    );

    if (!product) {
      return res.status(404).json({
        error: "Product not found.",
      });
    }

    return res.status(200).json(product);
  } catch (error) {
    handleDatabaseError(error, res);
  }
}
