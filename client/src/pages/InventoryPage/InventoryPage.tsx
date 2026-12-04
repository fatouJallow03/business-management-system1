
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  PackagePlus,
  Pencil,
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

type Filter = "all" | "low" | "out" | "available";

type ProductFormState = {
  name: string;
  image_url: string;
  unit_id: string;
  quantity: string;
  low_stock_threshold: string;
};

const emptyForm: ProductFormState = {
  name: "",
  image_url: "",
  unit_id: "",
  quantity: "0",
  low_stock_threshold: "5",
};

/**
 * Returns the current stock status.
 */
function getStatus(
  product: Product
): "out" | "low" | "available" {
  const quantity = Number(product.quantity);
  const threshold = Number(product.low_stock_threshold);

  if (quantity <= 0) return "out";
  if (quantity <= threshold) return "low";
  return "available";
}

/**
 * Validates a quantity supported by the database.
 */
function parseQuantity(
  value: string,
  label: string
): number {
  if (value.trim() === "") {
    throw new Error(`${label} is required.`);
  }

  const result = Number(value);

  if (
    !Number.isFinite(result) ||
    result < 0 ||
    result > 99999999.99 ||
    Math.round(result * 100) !== result * 100
  ) {
    throw new Error(
      `${label} must be a positive number with up to 2 decimals.`
    );
  }

  return result;
}

/**
 * Displays Walo products and lets authorized team
 * members create, edit and delete product records.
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
  const [deletingId, setDeletingId] = useState<string | null>(
    null
  );

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<Product | null>(null);

  const [form, setForm] =
    useState<ProductFormState>({ ...emptyForm });

  /**
   * Loads products and units from Walo's protected API.
   */
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadInventory() {
      try {
        const [productData, unitData] = await Promise.all([
          getProducts(controller.signal),
          getUnits(controller.signal),
        ]);

        if (!active) return;

        setProducts(productData);
        setUnits(unitData);
        setError("");
      } catch (caughtError) {
        if (!active) return;

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to load inventory."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInventory();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  /**
   * Reloads products and units without refreshing the page.
   */
  function refreshInventory() {
    setLoading(true);
    setNotice("");
    setReloadKey((previous) => previous + 1);
  }

  /**
   * Opens a blank form for a new product.
   */
  function openCreateForm() {
    setEditingProduct(null);
    setForm({ ...emptyForm });
    setFormError("");
    setNotice("");
    setFormOpen(true);
  }

  /**
   * Opens the form with an existing product's details.
   */
  function openEditForm(product: Product) {
    setEditingProduct(product);

    setForm({
      name: product.name,
      image_url: product.image_url ?? "",
      unit_id: product.unit_id,
      quantity: String(product.quantity),
      low_stock_threshold: String(
        product.low_stock_threshold
      ),
    });

    setFormError("");
    setNotice("");
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setEditingProduct(null);
    setFormError("");
  }

  /**
   * Saves either a new product or edited details.
   * Quantity can only be set when creating a product.
   */
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!canEdit || saving) return;

    setFormError("");
    setSaving(true);

    try {
      const name = form.name.trim();

      if (!name || name.length > 100) {
        throw new Error(
          "Product name must contain 1 to 100 characters."
        );
      }

      if (!units.some((unit) => unit.id === form.unit_id)) {
        throw new Error("Please choose a valid unit.");
      }

      const threshold = parseQuantity(
        form.low_stock_threshold,
        "Low-stock level"
      );

      const imageUrl = form.image_url.trim();

      if (imageUrl) {
        const parsedUrl = new URL(imageUrl);

        if (
          !["http:", "https:"].includes(parsedUrl.protocol)
        ) {
          throw new Error("Enter a valid image URL.");
        }
      }

      const details = {
        name,
        image_url: imageUrl || null,
        unit_id: form.unit_id,
        low_stock_threshold: threshold,
      };

      if (editingProduct) {
        const updated = await updateProduct(
          editingProduct.id,
          details
        );

        setProducts((current) =>
          current.map((product) =>
            product.id === updated.id ? updated : product
          )
        );

        setNotice("Product updated successfully.");
      } else {
        const quantity = parseQuantity(
          form.quantity,
          "Opening quantity"
        );

        const input: CreateProductInput = {
          ...details,
          quantity,
        };

        const created = await createProduct(input);

        setProducts((current) => [...current, created]);
        setNotice("Product added successfully.");
      }

      setFormOpen(false);
      setEditingProduct(null);
    } catch (caughtError) {
      setFormError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  /**
   * Deletes a product only after user confirmation.
   * The backend also checks the user's owner role.
   */
  async function handleDelete(product: Product) {
    if (!canDelete || deletingId) return;

    const confirmed = window.confirm(
      `Delete "${product.name}"?\n\n` +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setNotice("");
    setError("");

    try {
      await deleteProduct(product.id);

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      setNotice(`"${product.name}" was deleted.`);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to delete product."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const counts = useMemo(() => {
    const result = {
      all: products.length,
      low: 0,
      out: 0,
      available: 0,
    };

    for (const product of products) {
      result[getStatus(product)] += 1;
    }

    return result;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products
      .filter(
        (product) =>
          product.name.toLowerCase().includes(query) &&
          (filter === "all" || getStatus(product) === filter)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search, filter]);

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "available", label: "In stock" },
    { value: "low", label: "Low stock" },
    { value: "out", label: "Out of stock" },
  ];

  const unitSymbol = (unitId: string) =>
    units.find((unit) => unit.id === unitId)?.symbol ?? "";

  return (
    <div className={styles.inventory}>
      {/* PAGE HEADER */}

      <section className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>
            BUSINESS INVENTORY
          </span>

          <h1>Inventory</h1>

          <p>
            Manage your products and stay on top of stock.
          </p>
        </div>

        <div className={styles.headingActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={refreshInventory}
            disabled={loading}
          >
            <RefreshCw size={18} aria-hidden="true" />
            Refresh
          </button>

          {canEdit && (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={openCreateForm}
              disabled={loading || units.length === 0}
            >
              <PackagePlus size={19} aria-hidden="true" />
              Add Product
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className={styles.success} role="status">
          <CheckCircle2 size={19} aria-hidden="true" />
          {notice}
        </div>
      )}

      {/* PRODUCT SUMMARY */}

      <section
        className={styles.summaryGrid}
        aria-label="Inventory statistics"
      >
        <article className={styles.summaryCard}>
          <Package size={23} aria-hidden="true" />
          <span>Total Products</span>
          <strong>{loading || error ? "—" : counts.all}</strong>
        </article>

        <article
          className={`${styles.summaryCard} ${styles.lowCard}`}
        >
          <AlertTriangle size={23} aria-hidden="true" />
          <span>Low Stock</span>
          <strong>{loading || error ? "—" : counts.low}</strong>
        </article>

        <article
          className={`${styles.summaryCard} ${styles.outCard}`}
        >
          <Package size={23} aria-hidden="true" />
          <span>Out of Stock</span>
          <strong>{loading || error ? "—" : counts.out}</strong>
        </article>
      </section>

      {/* PRODUCT FORM */}

      {formOpen && canEdit && (
        <section
          className={styles.formPanel}
          aria-labelledby="product-form-title"
        >
          <div className={styles.formHeading}>
            <div>
              <span className={styles.eyebrow}>
                PRODUCT DETAILS
              </span>

              <h2 id="product-form-title">
                {editingProduct
                  ? "Edit Product"
                  : "Add New Product"}
              </h2>
            </div>

            <button
              type="button"
              className={styles.iconButton}
              onClick={closeForm}
              disabled={saving}
              aria-label="Close product form"
            >
              <X size={21} />
            </button>
          </div>

          <form
            onSubmit={(event) => void handleSubmit(event)}
            className={styles.productForm}
          >
            {formError && (
              <p className={styles.error} role="alert">
                {formError}
              </p>
            )}

            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Product name *</span>

                <input
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="e.g. Rice"
                  disabled={saving}
                />
              </label>

              <label className={styles.field}>
                <span>Measurement unit *</span>

                <select
                  required
                  value={form.unit_id}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      unit_id: event.target.value,
                    }))
                  }
                  disabled={saving}
                >
                  <option value="">Select a unit</option>

                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.name} ({unit.symbol})
                    </option>
                  ))}
                </select>
              </label>

              {!editingProduct && (
                <label className={styles.field}>
                  <span>Opening quantity *</span>

                  <input
                    type="number"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    required
                    value={form.quantity}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        quantity: event.target.value,
                      }))
                    }
                    disabled={saving}
                  />
                </label>
              )}

              <label className={styles.field}>
                <span>Low-stock alert level *</span>

                <input
                  type="number"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  required
                  value={form.low_stock_threshold}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      low_stock_threshold: event.target.value,
                    }))
                  }
                  disabled={saving}
                />
              </label>

              <label
                className={`${styles.field} ${styles.fullWidth}`}
              >
                <span>Image URL (optional)</span>

                <input
                  type="url"
                  value={form.image_url}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      image_url: event.target.value,
                    }))
                  }
                  placeholder="https://example.com/product.jpg"
                  disabled={saving}
                />
              </label>
            </div>

            {editingProduct && (
              <p className={styles.formNote}>
                Stock quantity cannot be edited here.
                Use Stock Movements when that feature
                is available.
              </p>
            )}

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingProduct
                    ? "Save Changes"
                    : "Add Product"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* PRODUCT TABLE */}

      <section
        className={styles.productsPanel}
        aria-labelledby="inventory-products-title"
      >
        <div className={styles.panelHeading}>
          <h2 id="inventory-products-title">
            Your Products
          </h2>

          <label className={styles.search}>
            <Search size={19} aria-hidden="true" />
            <span className={styles.srOnly}>
              Search products
            </span>

            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </label>
        </div>

        <div
          className={styles.filters}
          aria-label="Stock filters"
        >
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={`${styles.filter} ${
                filter === item.value
                  ? styles.activeFilter
                  : ""
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className={styles.emptyState} role="status">
            Loading your inventory...
          </p>
        ) : error && products.length === 0 ? (
          <p className={styles.emptyState}>
            Inventory is unavailable.
          </p>
        ) : filteredProducts.length === 0 ? (
          <p className={styles.emptyState}>
            {products.length === 0
              ? "No products yet. Add your first product."
              : "No products match your search."}
          </p>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Quantity</th>
                  <th scope="col">Alert level</th>
                  <th scope="col">Status</th>
                  {canEdit && (
                    <th scope="col">Actions</th>
                  )}
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const status = getStatus(product);

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className={styles.productName}>
                          <Package
                            size={21}
                            aria-hidden="true"
                          />

                          <strong>{product.name}</strong>
                        </div>
                      </td>

                      <td>
                        {Number(product.quantity)}{" "}
                        {unitSymbol(product.unit_id)}
                      </td>

                      <td>
                        {Number(
                          product.low_stock_threshold
                        )}{" "}
                        {unitSymbol(product.unit_id)}
                      </td>

                      <td>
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
                      </td>

                      {canEdit && (
                        <td>
                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              onClick={() =>
                                openEditForm(product)
                              }
                              disabled={saving || !!deletingId}
                              aria-label={`Edit ${product.name}`}
                              title="Edit product"
                            >
                              <Pencil size={18} />
                            </button>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDelete(product)
                                }
                                disabled={
                                  saving || !!deletingId
                                }
                                aria-label={`Delete ${product.name}`}
                                title="Delete product"
                                className={styles.deleteButton}
                              >
                                <Trash2 size={18} />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
