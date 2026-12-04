
import { useEffect, useState } from "react";

import Loader from "../../loader/Loader";
import SearchBar from "../search/searchBar/SearchBar";
import ProductCard from "../../ui/cards/productCard/ProductCard";

import { getProducts } from "../../../api/products";
import type { Product } from "../../../types/product";

import styles from "./InventoryList.module.scss";

type StockFilter =
  | "all"
  | "inStock"
  | "lowStock"
  | "outOfStock";

/**
 * Displays the products belonging to the logged-in business.
 *
 * Users can search products and filter them
 * based on their stock levels.
 */
export default function InventoryList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [stockFilter, setStockFilter] =
    useState<StockFilter>("all");
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState("");

  /**
   * Loads the inventory from the protected API.
   */
  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      try {
        const data = await getProducts();

        if (active) {
          setProducts(data);
        }
      } catch (caughtError) {
        if (active) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to load products."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchProducts();

    return () => {
      active = false;
    };
  }, []);

  /**
   * Filters products by their current stock levels.
   *
   * PostgreSQL numeric values can be returned
   * as strings, so we convert them before comparing.
   */
  const filteredStock = products.filter((product) => {
    const quantity = Number(product.quantity);
    const threshold = Number(product.low_stock_threshold);

    if (stockFilter === "all") {
      return true;
    }

    if (stockFilter === "outOfStock") {
      return quantity <= 0;
    }

    if (stockFilter === "lowStock") {
      return quantity > 0 && quantity <= threshold;
    }

    if (stockFilter === "inStock") {
      return quantity > threshold;
    }

    return false;
  });

  /**
   * Applies the search term after the stock filter.
   */
  const searchProducts = filteredStock.filter((product) =>
    product.name
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase())
  );

  if (loading) {
    return <Loader />;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  return (
    <>
      <SearchBar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
      />

      <div className={styles.filterBtns}>
        <button
          type="button"
          aria-pressed={stockFilter === "all"}
          onClick={() => setStockFilter("all")}
        >
          All
        </button>

        <button
          type="button"
          aria-pressed={stockFilter === "inStock"}
          onClick={() => setStockFilter("inStock")}
        >
          In Stock
        </button>

        <button
          type="button"
          aria-pressed={stockFilter === "lowStock"}
          onClick={() => setStockFilter("lowStock")}
        >
          Low Stock
        </button>

        <button
          type="button"
          aria-pressed={stockFilter === "outOfStock"}
          onClick={() => setStockFilter("outOfStock")}
        >
          Out of Stock
        </button>
      </div>

      {searchProducts.length === 0 ? (
        <p>No products found.</p>
      ) : (
        searchProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
          />
        ))
      )}
    </>
  );
}
