
import { API_URL } from "./url";

import type {
  Product,
  Unit,
  CreateProductInput,
  UpdateProductInput,
} from "../types/product";

/**
 * Makes a request using Walo's HTTP-only session cookie.
 */
async function productRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Your session has expired. Please sign in again."
      );
    }

    if (response.status === 403) {
      throw new Error(
        "You do not have permission for this action."
      );
    }

    if (response.status === 409) {
      throw new Error(
        "This product is linked to other records or references an invalid unit."
      );
    }

    let message = "Something went wrong.";

    try {
      const data: { error?: string } =
        await response.json();

      if (typeof data.error === "string") {
        message = data.error;
      }
    } catch {
      // Keep the fallback message.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}

/**
 * Returns products for the logged-in business.
 */
export function getProducts(
  signal?: AbortSignal
): Promise<Product[]> {
  return productRequest<Product[]>("/products", {
    signal,
  });
}

/**
 * Returns units configured in PostgreSQL.
 */
export function getUnits(
  signal?: AbortSignal
): Promise<Unit[]> {
  return productRequest<Unit[]>("/products/units", {
    signal,
  });
}

/**
 * Creates a product for the authenticated business.
 */
export function createProduct(
  input: CreateProductInput
): Promise<Product> {
  return productRequest<Product>("/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * Edits product information without changing stock.
 */
export function updateProduct(
  id: string,
  input: UpdateProductInput
): Promise<Product> {
  return productRequest<Product>(
    `/products/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
}

/**
 * Deletes a product. The backend requires owner access.
 */
export function deleteProduct(
  id: string
): Promise<Product> {
  return productRequest<Product>(
    `/products/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}
