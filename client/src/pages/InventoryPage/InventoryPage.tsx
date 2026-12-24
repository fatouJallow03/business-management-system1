
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  createProduct,
  deleteProduct,
  getProducts,
  getUnits,
  updateProduct,
} from "../../api/products";
import { useAuth } from "../../hooks/useAuth";
import type {
  Product,
  Unit,
  CreateProductInput,
} from "../../types/product";
import styles from "./InventoryPage.module.scss";

type Filter = "all" | "available" | "low" | "out";

type ProductForm = {
  name: string;
  unit_id: string;
  quantity: string;
  low_stock_threshold: string;
  image_url: string;
};

const emptyForm: ProductForm = {
  name: "",
  unit_id: "",
  quantity: "0",
  low_stock_threshold: "5",
  image_url: "",
};

/**
 * Finds a product's stock status.
 * PostgreSQL quantities may arrive as strings.
 */
function getStatus(product: Product): Exclude<Filter, "all"> {
  const quantity = Number(product.quantity);
  const minimum = Number(product.low_stock_threshold);

  if (quantity <= 0) return "out";
  if (quantity <= minimum) return "low";
  return "available";
}

/**
 * Converts user input into a valid stock quantity.
 */
function readAmount(value: string, label: string): number {
  const amount = Number(value);

  if (
    !value.trim() ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    amount > 99999999.99 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) >
      0.000001
  ) {
    throw new Error(
      `${label} must be between 0 and 99999999.99, with up to 2 decimals.`
    );
  }

  return amount;
}

/**
 * Inventory workspace for the current business.
 *
 * Uses a compact mobile-first layout while preserving
 * product creation, editing, search and permissions.
 */
export default function InventoryPage() {
  const { user } = useAuth();
  const canEdit =
    user?.role === "owner" || user?.role === "manager";
  const canDelete = user?.role === "owner";

  const [products, setProducts] = useState<Product[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>({ ...emptyForm });
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      try {
        const [productData, unitData] = await Promise.all([
          getProducts(controller.signal),
          getUnits(controller.signal),
        ]);

        if (!active) return;

        setProducts(productData);
        setUnits(unitData);
        setError("");
      } catch (caught) {
        if (!active) return;

        setError(
          caught instanceof Error
            ? caught.message
            : "Unable to load inventory."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  function refresh() {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  }

  /**
   * Opens the short form for a new or existing product.
   */
  function openForm(product?: Product) {
    if (!canEdit) return;

    setEditing(product ?? null);
    setForm(
      product
        ? {
            name: product.name,
            unit_id: product.unit_id,
            quantity: String(product.quantity),
            low_stock_threshold: String(
              product.low_stock_threshold
            ),
            image_url: product.image_url ?? "",
          }
        : { ...emptyForm }
    );

    setFormError("");
    setNotice("");
    setFormOpen(true);

    // Focus the product name when the form becomes visible.
    requestAnimationFrame(() => nameInputRef.current?.focus());
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setFormError("");
  }

  function setField<K extends keyof ProductForm>(
    field: K,
    value: ProductForm[K]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  /**
   * Saves product details.
   * Existing stock cannot be changed through this form.
   */
  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit || saving) return;

    setSaving(true);
    setFormError("");

    try {
      const name = form.name.trim();

      if (!name || name.length > 100) {
        throw new Error("Enter a product name (1–100 characters).");
      }

      if (!units.some((unit) => unit.id === form.unit_id)) {
        throw new Error("Choose a measurement unit.");
      }

      const image = form.image_url.trim();

      if (image) {
        let url: URL;
        try {
          url = new URL(image);
        } catch {
          throw new Error("Enter a valid image URL.");
        }

        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error("Image URL must start with http or https.");
        }
      }

      const details = {
        name,
        unit_id: form.unit_id,
        image_url: image || null,
        low_stock_threshold: readAmount(
          form.low_stock_threshold,
          "Low-stock alert"
        ),
      };

      if (editing) {
        const updated = await updateProduct(editing.id, details);
        setProducts((current) =>
          current.map((item) =>
            item.id === updated.id ? updated : item
          )
        );
        setNotice("Product updated.");
      } else {
        const input: CreateProductInput = {
          ...details,
          quantity: readAmount(form.quantity, "Opening quantity"),
        };

        const created = await createProduct(input);
        setProducts((current) => [...current, created]);
        setNotice("Product added.");
      }

      setFormOpen(false);
      setEditing(null);
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Could not save product."
      );
    } finally {
      setSaving(false);
    }
  }

  /**
   * Removes a product after the owner confirms the action.
   */
  async function removeProduct(product: Product) {
    if (!canDelete || deletingId) return;

    if (!window.confirm(`Delete "${product.name}" permanently?`)) {
      return;
    }

    setDeletingId(product.id);
    setError("");
    setNotice("");

    try {
      await deleteProduct(product.id);
      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );
      setNotice("Product deleted.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not delete product."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const counts = useMemo(() => {
    const result = { all: products.length, available: 0, low: 0, out: 0 };

    for (const product of products) {
      result[getStatus(product)] += 1;
    }

    return result;
  }, [products]);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products
      .filter(
        (product) =>
          product.name.toLowerCase().includes(query) &&
          (filter === "all" || getStatus(product) === filter)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search, filter]);

  const unitSymbol = (unitId: string) =>
    units.find((unit) => unit.id === unitId)?.symbol ?? "";

  const filters: { key: Filter; name: string }[] = [
    { key: "all", name: "All" },
    { key: "available", name: "In stock" },
    { key: "low", name: "Low stock" },
    { key: "out", name: "Out of stock" },
  ];

  return (
    <div className={styles.inventory}>
      <header className={styles.pageHeader}>
        <div>
          <h1>Inventory</h1>
          <p>Keep track of what your business has.</p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshButton}
            onClick={refresh}
            disabled={loading}
            aria-label="Refresh inventory"
            title="Refresh inventory"
          >
            <RefreshCw size={19} aria-hidden="true" />
          </button>

          {canEdit && (
            <button
              type="button"
              className={styles.addButton}
              onClick={() => openForm()}
              disabled={loading || units.length === 0}
            >
              <Plus size={19} aria-hidden="true" />
              Add product
            </button>
          )}
        </div>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          {error}
        </p>
      )}

      {notice && (
        <p className={styles.success} role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          {notice}
        </p>
      )}

      <section
        className={styles.summary}
        aria-label="Stock overview"
        aria-busy={loading}
      >
        <div className={styles.summaryCard}>
          <strong>{loading || error ? "—" : counts.all}</strong>
          <span>Products</span>
        </div>
        <div className={`${styles.summaryCard} ${styles.lowCard}`}>
          <strong>{loading || error ? "—" : counts.low}</strong>
          <span>Low stock</span>
        </div>
        <div className={`${styles.summaryCard} ${styles.outCard}`}>
          <strong>{loading || error ? "—" : counts.out}</strong>
          <span>Out of stock</span>
        </div>
      </section>

      {formOpen && canEdit && (
        <section
          className={styles.formPanel}
          aria-labelledby="product-form-title"
        >
          <div className={styles.formHeading}>
            <div>
              <h2 id="product-form-title">
                {editing ? "Edit product" : "Add a product"}
              </h2>
              <p>
                {editing
                  ? "Update the product information below."
                  : "Just a few details to get started."}
              </p>
            </div>

            <button
              type="button"
              className={styles.iconButton}
              onClick={closeForm}
              disabled={saving}
              aria-label="Close form"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <form
            className={styles.productForm}
            onSubmit={(event) => void saveProduct(event)}
          >
            {formError && (
              <p className={styles.error} role="alert">
                {formError}
              </p>
            )}

            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Product name</span>
                <input
                  ref={nameInputRef}
                  required
                  maxLength={100}
                  autoComplete="off"
                  placeholder="e.g. Rice"
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  disabled={saving}
                />
              </label>

              <label className={styles.field}>
                <span>Unit</span>
                <select
                  required
                  value={form.unit_id}
                  onChange={(e) => setField("unit_id", e.target.value)}
                  disabled={saving}
                >
                  <option value="">Select unit</option>
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.name} ({unit.symbol})
                    </option>
                  ))}
                </select>
              </label>

              {!editing && (
                <label className={styles.field}>
                  <span>Starting quantity</span>
                  <input
                    type="number"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    required
                    inputMode="decimal"
                    value={form.quantity}
                    onChange={(e) => setField("quantity", e.target.value)}
                    disabled={saving}
                  />
                  <small>How much do you have now?</small>
                </label>
              )}

              <label className={styles.field}>
                <span>Low-stock alert</span>
                <input
                  type="number"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  required
                  inputMode="decimal"
                  value={form.low_stock_threshold}
                  onChange={(e) =>
                    setField("low_stock_threshold", e.target.value)
                  }
                  disabled={saving}
                />
                <small>Alert me when stock reaches this amount.</small>
              </label>
            </div>

            <details className={styles.optional}>
              <summary>
                Optional details
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <label className={styles.field}>
                <span>Image URL</span>
                <input
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  value={form.image_url}
                  onChange={(e) => setField("image_url", e.target.value)}
                  disabled={saving}
                />
              </label>
            </details>

            {editing && (
              <p className={styles.hint}>
                To change the amount in stock, use Stock Movements
                when that feature is available.
              </p>
            )}

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={styles.saveButton}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editing
                    ? "Save changes"
                    : "Save product"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.productSection} aria-labelledby="products-heading">
        <div className={styles.sectionHeading}>
          <h2 id="products-heading">Products</h2>
          <span>{loading || error ? "—" : visibleProducts.length} shown</span>
        </div>

        <label className={styles.search}>
          <Search size={19} aria-hidden="true" />
          <span className={styles.srOnly}>Search products</span>
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className={styles.filters} aria-label="Filter products">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={filter === item.key}
              className={`${styles.filter} ${
                filter === item.key ? styles.activeFilter : ""
              }`}
              onClick={() => setFilter(item.key)}
            >
              {item.name}
            </button>
          ))}
        </div>

        {loading ? (
          <p className={styles.emptyState} role="status">Loading products...</p>
        ) : error && products.length === 0 ? (
          <p className={styles.emptyState}>Inventory is unavailable.</p>
        ) : visibleProducts.length === 0 ? (
          <div className={styles.emptyState}>
            <Package size={28} aria-hidden="true" />
            <strong>
              {products.length === 0 ? "No products yet" : "Nothing found"}
            </strong>
            <span>
              {products.length === 0
                ? "Add your first product to start tracking stock."
                : "Try another search or filter."}
            </span>
          </div>
        ) : (
          <ul className={styles.productList}>
            {visibleProducts.map((product) => {
              const status = getStatus(product);
              const quantity =
                `${Number(product.quantity)} ${unitSymbol(product.unit_id)}`;

              return (
                <li className={styles.productRow} key={product.id}>
                  <span className={styles.productIcon} aria-hidden="true">
                    <Package size={21} />
                  </span>

                  <div className={styles.productDetails}>
                    <strong>{product.name}</strong>
                    <span>{quantity} remaining</span>
                  </div>

                  <span
                    className={`${styles.status} ${
                      status === "out"
                        ? styles.outStatus
                        : status === "low"
                          ? styles.lowStatus
                          : styles.availableStatus
                    }`}
                  >
                    {status === "out"
                      ? "Out of stock"
                      : status === "low"
                        ? "Low stock"
                        : "In stock"}
                  </span>

                  {canEdit && (
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        title="Edit product"
                        aria-label={`Edit ${product.name}`}
                        onClick={() => openForm(product)}
                        disabled={saving || !!deletingId}
                      >
                        <Pencil size={18} aria-hidden="true" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          title="Delete product"
                          aria-label={`Delete ${product.name}`}
                          onClick={() => void removeProduct(product)}
                          disabled={saving || !!deletingId}
                          className={styles.deleteButton}
                        >
                          <Trash2 size={18} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
