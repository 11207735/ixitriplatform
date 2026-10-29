"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Eye,
  FolderOpen,
  Store,
  ArrowUpRight,
} from "lucide-react";
import {
  usePlatform,
  updatePlatform,
  auditEntry,
} from "@/features/platform/store";
import {
  getShopProducts,
  getSharedShopSettings,
  displayPrice,
  type ShopCollection,
} from "@/features/platform/shop-catalog";
import { ImageUpload } from "@/features/platform/image-upload";
import { ProductImage } from "@/features/products/product-image";
import type { AdminProduct } from "../types";
import { formatMoney } from "@/lib/format";
import { ProductForm } from "../components/product-form";
import { DataTable } from "../components/data-table";
import {
  Field,
  Modal,
  Panel,
  SectionIntro,
  SearchToolbar,
  StatusBadge,
} from "../components/primitives";
import { saveSharedProduct } from "@/features/platform/shared-products";
import { useRouter } from "next/navigation";
import { PlatformView } from "./platform";
import { useAdmin } from "../admin-context";

function ProductPreview({
  product,
  onClose,
}: {
  product: AdminProduct;
  onClose: () => void;
}) {
  const images = product.gallery?.length ? product.gallery : [product.image];
  const [selected, setSelected] = useState(0);
  const sale = displayPrice(product);
  return (
    <Modal title="Product preview" onClose={onClose} wide>
      <div className="ad-shop-preview">
        <div>
          <ProductImage image={images[selected]} width={500} height={500} />
          <div className="ad-shop-thumbnails">
            {images.map((image, index) => (
              <button
                key={`${image.src}-${index}`}
                type="button"
                aria-label={`Preview image ${index + 1}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
              >
                <ProductImage image={image} width={70} height={70} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="ad-kicker">{product.category}</p>
          <h3>{product.title}</h3>
          <p>{product.description}</p>
          <p className="ad-shop-preview-price">
            {sale !== product.price && <del>{formatMoney(product.price)}</del>}{" "}
            <strong>{formatMoney(sale)}</strong>
          </p>
          <StatusBadge status={product.status} />
          <p className="ad-muted">
            Browser preview. This reduction does not change the price charged on
            Etsy.
          </p>
        </div>
      </div>
    </Modal>
  );
}

export function CollectionForm({
  collection,
  owner,
  products,
  onClose,
}: {
  collection: ShopCollection | null;
  owner: string;
  products: AdminProduct[];
  onClose: () => void;
}) {
  const [image, setImage] = useState(collection?.image ?? "");
  const [selected, setSelected] = useState(collection?.productIds ?? []);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    if (title.length < 3 || description.length < 10) {
      setError(
        "Enter a title of at least 3 characters and a description of at least 10 characters.",
      );
      return;
    }
    const next: ShopCollection = {
      id: collection?.id ?? crypto.randomUUID(),
      owner,
      title,
      description,
      translations: Object.fromEntries(
        (["EN", "FR", "ES"] as const).flatMap((language) => {
          const title = String(data.get(`title${language}`) ?? "").trim();
          const description = String(
            data.get(`description${language}`) ?? "",
          ).trim();
          return title || description
            ? [[language, { title, description }]]
            : [];
        }),
      ),
      image,
      productIds: selected.filter((id) =>
        products.some((product) => product.id === id),
      ),
      active: data.get("active") === "on",
    };
    try {
      updatePlatform((state) => ({
        ...state,
        collections: [
          next,
          ...state.collections.filter((item) => item.id !== next.id),
        ],
        audit: [
          auditEntry("collection saved", next.id, `Collection for ${owner}`),
          ...state.audit,
        ],
      }));
      onClose();
    } catch {
      setError(
        "Browser storage is full or unavailable. Remove an image and try again.",
      );
    }
  }
  return (
    <Modal
      title={collection ? "Edit collection" : "Add collection"}
      onClose={onClose}
      wide
    >
      <form className="ad-form" onSubmit={submit}>
        {error && (
          <p className="ad-form-error" role="alert">
            {error}
          </p>
        )}
        <Field label="Collection title">
          <input
            name="title"
            required
            minLength={3}
            maxLength={120}
            defaultValue={collection?.title}
          />
        </Field>
        <Field label="Collection description">
          <textarea
            name="description"
            required
            minLength={10}
            maxLength={2000}
            rows={3}
            defaultValue={collection?.description}
          />
        </Field>
        <ImageUpload
          label="Collection image"
          value={image}
          onChange={setImage}
        />
        {(["EN", "FR", "ES"] as const).map((language) => (
          <div className="ad-form-grid" key={language}>
            <Field
              label={`Collection title (${language})`}
              hint="Optional. Missing translations keep the original text."
            >
              <input
                name={`title${language}`}
                maxLength={120}
                defaultValue={collection?.translations?.[language]?.title ?? ""}
              />
            </Field>
            <Field label={`Collection description (${language})`}>
              <textarea
                name={`description${language}`}
                maxLength={2000}
                rows={3}
                defaultValue={
                  collection?.translations?.[language]?.description ?? ""
                }
              />
            </Field>
          </div>
        ))}
        <fieldset className="ad-fieldset ad-shop-product-picker">
          <legend>Products in this collection</legend>
          {products.length ? (
            products.map((product) => (
              <label key={product.id} className="ad-check">
                <input
                  type="checkbox"
                  checked={selected.includes(product.id)}
                  onChange={(event) =>
                    setSelected((ids) =>
                      event.target.checked
                        ? [...ids, product.id]
                        : ids.filter((id) => id !== product.id),
                    )
                  }
                />
                <span>
                  {product.title}
                  <small>
                    {formatMoney(displayPrice(product))} · {product.status}
                  </small>
                </span>
              </label>
            ))
          ) : (
            <p className="ad-muted">
              Add products to the shared shop first. You can save an empty
              collection and fill it later.
            </p>
          )}
        </fieldset>
        <label className="ad-check">
          <input
            type="checkbox"
            name="active"
            defaultChecked={collection?.active ?? true}
          />
          Show this collection in all guide shops
        </label>
        <div className="ad-dialog-actions">
          <button type="button" className="ad-button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ad-button ad-primary">
            Save collection
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ShopCatalogEditor({
  owner,
  shopPath,
}: {
  owner: string;
  shopPath?: string;
}) {
  const state = usePlatform();
  const products = getShopProducts(state, owner).filter(
    (product) =>
      product.localOnly ||
      getSharedShopSettings(state)?.publishedProductIds?.includes(product.id),
  );
  const collections = state.collections.filter(
    (collection) => collection.owner === owner,
  );
  const [query, setQuery] = useState("");
  const [productForm, setProductForm] = useState<AdminProduct | "new" | null>(
    null,
  );
  const [preview, setPreview] = useState<AdminProduct | null>(null);
  const [collectionForm, setCollectionForm] = useState<
    ShopCollection | "new" | null
  >(null);
  const [deletingCollection, setDeletingCollection] =
    useState<ShopCollection | null>(null);
  const [removing, setRemoving] = useState<AdminProduct | null>(null);
  const [addingExisting, setAddingExisting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const rows = products.filter((product) =>
    `${product.title} ${product.description} ${product.id}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const available = state.products.filter(
    (product) =>
      !product.sourceProductId &&
      !products.some((item) => item.id === product.id),
  );
  function mutate(
    change: Parameters<typeof updatePlatform>[0],
    message: string,
  ) {
    try {
      updatePlatform(change);
      setFeedback(message);
      return true;
    } catch {
      setFeedback("Could not save. Browser storage is full or unavailable.");
      return false;
    }
  }
  function editProduct(product: AdminProduct) {
    setProductForm(product);
  }
  function saveProduct(product: AdminProduct) {
    updatePlatform((current) => ({
      ...saveSharedProduct(current, product),
      audit: [
        auditEntry(
          "shared product saved",
          product.id,
          "Product details updated across guide shops",
        ),
        ...current.audit,
      ],
    }));
    setFeedback("Product saved across all guide shops.");
  }
  return (
    <div className="ad-shop-editor" id="platform-products">
      {feedback && (
        <p className="ad-notice" role="status">
          {feedback}
        </p>
      )}
      <Panel
        title="Products"
        subtitle="Products, images, prices and reductions are shared by every guide shop."
        actions={
          <div className="ad-shop-actions">
            <button
              className="ad-button"
              onClick={() => {
                setPicked([]);
                setAddingExisting(true);
              }}
            >
              Add existing products
            </button>
            <button
              className="ad-button ad-primary"
              onClick={() => {
                setProductForm("new");
              }}
            >
              <Plus size={16} />
              Add product
            </button>
          </div>
        }
      >
        <SearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Search shop products"
        />
        <DataTable
          label="Shop products"
          rows={rows}
          columns={[
            {
              key: "product",
              label: "Product",
              render: (product) => (
                <div className="ad-product-cell">
                  <ProductImage
                    image={product.image}
                    width={42}
                    height={52}
                    className="ad-cover-image"
                  />
                  <span>
                    <strong>{product.title}</strong>
                    <small>
                      {product.category} · {product.gallery?.length ?? 1}{" "}
                      image(s)
                    </small>
                  </span>
                </div>
              ),
            },
            {
              key: "price",
              label: "Price & reduction",
              render: (product) => (
                <span>
                  {formatMoney(product.price)}
                  <small className="ad-cell-sub">
                    {product.promotionalPrice
                      ? `Sale: ${formatMoney(product.promotionalPrice)}`
                      : "No reduction"}
                  </small>
                </span>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (product) => <StatusBadge status={product.status} />,
            },
            {
              key: "actions",
              label: "Actions",
              render: (product) => (
                <div className="ad-row-actions">
                  <button
                    className="ad-icon-button"
                    aria-label={`Edit ${product.title}`}
                    onClick={() => editProduct(product)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="ad-icon-button"
                    aria-label={`Preview ${product.title}`}
                    onClick={() => setPreview(product)}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    className="ad-button ad-small-button"
                    onClick={() => setRemoving(product)}
                  >
                    Remove
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Panel>
      {
        <Panel
          title="Collections"
          subtitle="Each collection has its own title, description, image, and product selection."
          actions={
            <button
              className="ad-button ad-primary"
              onClick={() => setCollectionForm("new")}
            >
              <Plus size={16} />
              Add collection
            </button>
          }
        >
          <div className="ad-shop-collections">
            {collections.length ? (
              collections.map((collection) => (
                <article key={collection.id} data-collection-id={collection.id}>
                  {collection.image ? (
                    <ProductImage
                      image={{
                        src: collection.image,
                        alt: collection.title,
                        kind: "catalog_photo",
                      }}
                      width={220}
                      height={150}
                    />
                  ) : (
                    <span className="ad-shop-collection-symbol">
                      <FolderOpen size={30} />
                    </span>
                  )}
                  <div>
                    <h3>{collection.title}</h3>
                    <p>{collection.description}</p>
                    <small>
                      {collection.productIds.length} products ·{" "}
                      {collection.active ? "Visible" : "Hidden"}
                    </small>
                    <div className="ad-shop-actions">
                      <button
                        className="ad-button ad-small-button"
                        onClick={() => setCollectionForm(collection)}
                      >
                        Edit collection
                      </button>
                      <button
                        className="ad-button ad-small-button"
                        onClick={() => setDeletingCollection(collection)}
                      >
                        Delete collection
                      </button>
                      {collection.active && shopPath && (
                        <Link
                          className="ad-button ad-small-button"
                          href={`${shopPath}?collection=${collection.id}&lang=all`}
                        >
                          Preview <ArrowUpRight size={14} />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="ad-empty">
                <FolderOpen size={28} />
                <h3>Your first collection starts here.</h3>
                <p>Add a collection, then choose its products.</p>
              </div>
            )}
          </div>
        </Panel>
      }
      {productForm && (
        <ProductForm
          key={productForm === "new" ? "new" : productForm.id}
          shopOwner={owner}
          product={productForm === "new" ? null : productForm}
          onSave={saveProduct}
          onClose={() => setProductForm(null)}
        />
      )}
      {preview && (
        <ProductPreview product={preview} onClose={() => setPreview(null)} />
      )}
      {collectionForm && (
        <CollectionForm
          collection={collectionForm === "new" ? null : collectionForm}
          owner={owner}
          products={products}
          onClose={() => setCollectionForm(null)}
        />
      )}
      {removing && (
        <Modal
          title="Remove product from all guide shops?"
          onClose={() => setRemoving(null)}
        >
          <p className="ad-muted">
            This product will be removed from every guide shop and all shared
            collections.
          </p>
          <div className="ad-dialog-actions">
            <button className="ad-button" onClick={() => setRemoving(null)}>
              Cancel
            </button>
            <button
              className="ad-button ad-danger"
              onClick={() => {
                const id = removing.id;
                if (
                  mutate((current) => {
                    const shop = current.shops[owner] ?? {
                      excludedProductIds: [],
                      assignedProductIds: [],
                    };
                    return {
                      ...current,
                      shops: {
                        ...current.shops,
                        [owner]: {
                          ...shop,
                          assignedProductIds: shop.assignedProductIds.filter(
                            (item) => item !== id,
                          ),
                          excludedProductIds: [
                            ...new Set([...shop.excludedProductIds, id]),
                          ],
                        },
                      },
                      collections: current.collections.map((collection) =>
                        collection.owner === owner
                          ? {
                              ...collection,
                              productIds: collection.productIds.filter(
                                (item) => item !== id,
                              ),
                            }
                          : collection,
                      ),
                    };
                  }, "Product removed from all guide shops.")
                )
                  setRemoving(null);
              }}
            >
              Remove product
            </button>
          </div>
        </Modal>
      )}
      {deletingCollection && (
        <Modal
          title="Delete collection?"
          onClose={() => setDeletingCollection(null)}
        >
          <p className="ad-muted">
            Products remain in your catalog. Only this collection is removed.
          </p>
          <div className="ad-dialog-actions">
            <button
              className="ad-button"
              onClick={() => setDeletingCollection(null)}
            >
              Cancel
            </button>
            <button
              className="ad-button ad-danger"
              onClick={() => {
                if (
                  mutate(
                    (current) => ({
                      ...current,
                      collections: current.collections.filter(
                        (collection) => collection.id !== deletingCollection.id,
                      ),
                    }),
                    "Collection deleted.",
                  )
                )
                  setDeletingCollection(null);
              }}
            >
              Delete collection
            </button>
          </div>
        </Modal>
      )}
      {addingExisting && (
        <Modal
          title="Add existing products"
          onClose={() => setAddingExisting(false)}
          wide
        >
          <div className="ad-shop-product-picker">
            {available.length ? (
              available.map((product) => (
                <label key={product.id} className="ad-check">
                  <input
                    type="checkbox"
                    checked={picked.includes(product.id)}
                    onChange={(event) =>
                      setPicked((ids) =>
                        event.target.checked
                          ? [...ids, product.id]
                          : ids.filter((id) => id !== product.id),
                      )
                    }
                  />
                  {product.title}
                </label>
              ))
            ) : (
              <p className="ad-muted">
                All eligible products are already in the shared shop. Add a new
                product to grow the catalog.
              </p>
            )}
          </div>
          <div className="ad-dialog-actions">
            <button
              className="ad-button"
              onClick={() => setAddingExisting(false)}
            >
              Cancel
            </button>
            <button
              className="ad-button ad-primary"
              disabled={!picked.length}
              onClick={() => {
                if (
                  mutate((current) => {
                    const shop = current.shops[owner] ?? {
                      assignedProductIds: [],
                      excludedProductIds: [],
                    };
                    return {
                      ...current,
                      shops: {
                        ...current.shops,
                        [owner]: {
                          ...shop,
                          publishedProductIds: [
                            ...new Set([
                              ...(shop.publishedProductIds ?? []),
                              ...picked,
                            ]),
                          ],
                          design: shop.design?.productIds
                            ? {
                                ...shop.design,
                                productIds: [
                                  ...new Set([
                                    ...shop.design.productIds,
                                    ...picked,
                                  ]),
                                ],
                              }
                            : shop.design,
                          assignedProductIds: [
                            ...new Set([...shop.assignedProductIds, ...picked]),
                          ],
                          excludedProductIds: shop.excludedProductIds.filter(
                            (id) => !picked.includes(id),
                          ),
                        },
                      },
                    };
                  }, "Products added to all guide shops.")
                )
                  setAddingExisting(false);
              }}
            >
              Add selected products
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function PlatformEditView() {
  const router = useRouter();
  return (
    <>
      <section
        className="ad-partner-launcher"
        aria-label="Partner Space preview"
      >
        <button
          type="button"
          className="ad-partner-wordmark"
          aria-label="Preview IXITRI Partner Space"
          onDoubleClick={() => router.push("/partners")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              router.push("/partners");
            }
          }}
        >
          IXITRI
        </button>
        <p>Double-click to preview the Partner Space</p>
      </section>
      <PlatformView section="platform" />
    </>
  );
}
export function GuideShopsView() {
  const { shared } = useAdmin();
  return (
    <>
      <SectionIntro
        title="All Guide Shops"
        description="One shared shop for every guide. Product, collection and design changes apply to all guide shops."
      />
      <Panel title="Shared shop settings">
        <div className="ad-form ad-form-padded">
          <div className="ad-shop-identity">
            <Store size={22} />
            <div>
              <strong>All guides</strong>
              <small>Existing and newly approved guides use this shop.</small>
            </div>
            <Link className="ad-button" href="/preview/shops/all?lang=all">
              Preview shared shop <ArrowUpRight size={16} />
            </Link>
            <Link
              className="ad-button ad-primary"
              href="/preview/shops/all/edit"
            >
              <Pencil size={16} /> Edit store design
            </Link>
          </div>
          <p className="ad-muted">
            {shared
              ? "Saved changes update all guide shops across devices."
              : "Changes are saved in this browser."}{" "}
            Each guide keeps their own promo code, sales and wallet.
          </p>
        </div>
      </Panel>
      <ShopCatalogEditor owner="platform" shopPath="/preview/shops/all" />
    </>
  );
}
