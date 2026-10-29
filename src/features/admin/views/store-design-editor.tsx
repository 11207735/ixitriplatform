"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  usePlatform,
  updatePlatform,
  auditEntry,
} from "@/features/platform/store";
import {
  getGuideStoreProducts,
  getSharedShopSettings,
  type ShopDesign,
} from "@/features/platform/shop-catalog";
import { ImageUpload } from "@/features/platform/image-upload";
import { isCatalogImageSource } from "@/features/products/images";
import { GuideStorefront } from "@/features/storefront/components/storefront";
import { selectMainProduct } from "@/features/storefront/shop-presentation";
import { useAdmin } from "../admin-context";
import { ProductForm } from "../components/product-form";
import { Field, Modal } from "../components/primitives";
import type { AdminProduct } from "../types";

export function StoreDesignEditor() {
  const id = "platform";
  const state = usePlatform();

  const { saveProduct } = useAdmin();
  const saved = getSharedShopSettings(state)?.design;
  const [draft, setDraft] = useState<ShopDesign | null>(null);
  const [panel, setPanel] = useState<"appearance" | "main" | null>(null);
  const [editingProduct, setEditingProduct] = useState<
    AdminProduct | "new" | null
  >(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const design = draft ?? saved;
  const available = getGuideStoreProducts(state, id, {
    ...saved,
    productIds: undefined,
  });
  const visible = getGuideStoreProducts(state, id, design);
  const main = selectMainProduct(visible, design);
  function change(next: Partial<ShopDesign>) {
    setDraft((value) => ({ ...saved, ...value, ...next }));
  }
  function open(next: typeof panel) {
    setDraft({ ...saved });
    setError("");
    setPanel(next);
  }
  function close() {
    setPanel(null);
    setDraft(null);
    setError("");
  }
  function persist(next: ShopDesign) {
    updatePlatform((current) => ({
      ...current,
      shops: {
        ...current.shops,
        [id]: {
          ...(current.shops[id] ?? {
            assignedProductIds: [],
            excludedProductIds: [],
          }),
          design: next,
        },
      },
      audit: [
        auditEntry(
          "store design saved",
          id,
          "Shared presentation updated across all guide shops",
        ),
        ...current.audit,
      ],
    }));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    for (const value of [design?.backgroundImage, design?.profileImage]) {
      if (value && !isCatalogImageSource(value)) {
        setError(
          "Choose an uploaded image, a local image path, or an approved image URL.",
        );
        return;
      }
    }
    if (
      panel === "main" &&
      design?.mainProductId &&
      !visible.some((product) => product.id === design.mainProductId)
    ) {
      setError(
        "Select a visible active main product, or choose no main product.",
      );
      return;
    }
    try {
      persist(design ?? {});
      close();
      setMessage("Store design saved for all guide shops.");
    } catch {
      setError("Could not save. Browser storage is full or unavailable.");
    }
  }
  function editMain() {
    setPanel(null);
    setEditingProduct(main ?? "new");
  }
  function saveEditedProduct(product: AdminProduct) {
    saveProduct(product);
    if (!main || product.featured || draft)
      persist({
        ...saved,
        ...draft,
        mainProductId: product.id,
        productIds: saved?.productIds
          ? [...new Set([...saved.productIds, product.id])]
          : undefined,
      });
    setEditingProduct(null);
    setDraft(null);
    setMessage(
      "Product saved. The store uses its saved image, title and description.",
    );
  }
  return (
    <div className="sd-editor">
      <header className="sd-toolbar" aria-label="Store design tools">
        <Link href="/admin/guide-shops">← Guide Shops</Link>
        <strong>All guides · Shared store editor</strong>
        <button type="button" onClick={() => open("appearance")}>
          Background &amp; guide card
        </button>
        <button type="button" onClick={() => open("main")}>
          Main product
        </button>
        <button type="button" onClick={() => setEditingProduct("new")}>
          Add product
        </button>
        {message && <span role="status">{message}</span>}
      </header>
      <GuideStorefront
        guide={{
          name: "Your local guide",
          city: "Morocco",
          referralCode: "GUIDE_PREVIEW",
          promoCode: "GUIDE_PREVIEW",
          preferredLanguage: "EN",
          status: "approved",
          dataMode: "demo",
        }}
        products={[]}
        categories={[]}
        sharedShopPreview
        designOverride={design}
      />
      {panel === "appearance" && (
        <Modal title="Background & guide card" onClose={close} wide>
          <form className="ad-form" onSubmit={submit}>
            {error && (
              <p className="ad-form-error" role="alert">
                {error}
              </p>
            )}
            <Field label="Product page background image path or URL">
              <input
                value={design?.backgroundImage ?? ""}
                onChange={(event) =>
                  change({ backgroundImage: event.target.value })
                }
                placeholder="/storefront/luxury/moroccan-riad-sunset.png"
              />
            </Field>
            <ImageUpload
              label="Upload product page background"
              value={design?.backgroundImage ?? ""}
              onChange={(value) => change({ backgroundImage: value })}
            />
            <div className="ad-form-grid">
              <Field
                label="Preview guide display name"
                hint="Used in this preview. Live shops show each guide’s shop name or first name."
              >
                <input
                  value={design?.profileName ?? ""}
                  onChange={(event) =>
                    change({ profileName: event.target.value })
                  }
                  maxLength={100}
                />
              </Field>
              <Field label="Shared guide description">
                <textarea
                  value={design?.profileSubtitle ?? ""}
                  onChange={(event) =>
                    change({ profileSubtitle: event.target.value })
                  }
                  maxLength={240}
                  rows={3}
                />
              </Field>
              <Field label="Store name">
                <input
                  value={design?.brandName ?? "IXITRI"}
                  onChange={(event) =>
                    change({ brandName: event.target.value })
                  }
                  maxLength={50}
                />
              </Field>
              {(["EN", "FR", "ES"] as const).map((language) => (
                <Field
                  key={language}
                  label={`Shared guide description (${language})`}
                  hint="Missing translations keep your original description. Leave all descriptions empty to use the translated default."
                >
                  <textarea
                    value={design?.profileSubtitles?.[language] ?? ""}
                    onChange={(event) =>
                      change({
                        profileSubtitles: {
                          ...design?.profileSubtitles,
                          [language]: event.target.value,
                        },
                      })
                    }
                    maxLength={500}
                    rows={3}
                  />
                </Field>
              ))}
            </div>
            <Field
              label="Shared guide image path or URL"
              hint="Default photo for guides who have not uploaded their own profile photo."
            >
              <input
                value={design?.profileImage ?? ""}
                onChange={(event) =>
                  change({ profileImage: event.target.value })
                }
              />
            </Field>
            <ImageUpload
              label="Upload shared guide photo"
              value={design?.profileImage ?? ""}
              onChange={(value) => change({ profileImage: value })}
            />
            <div className="ad-dialog-actions">
              <button type="button" className="ad-button" onClick={close}>
                Cancel
              </button>
              <button className="ad-button ad-primary" type="submit">
                Save store design
              </button>
            </div>
          </form>
        </Modal>
      )}
      {panel === "main" && (
        <Modal title="Main product" onClose={close} wide>
          <form className="ad-form" onSubmit={submit}>
            {error && (
              <p className="ad-form-error" role="alert">
                {error}
              </p>
            )}
            <Field label="Main product shown in the store">
              <select
                value={
                  design?.mainProductId === undefined
                    ? "automatic"
                    : (design.mainProductId ?? "")
                }
                onChange={(event) =>
                  change({
                    mainProductId:
                      event.target.value === "automatic"
                        ? undefined
                        : event.target.value || null,
                  })
                }
              >
                <option value="automatic">
                  Use an Admin-saved featured product or scrapbook
                </option>
                <option value="">No main product</option>
                {available.map((product) => (
                  <option value={product.id} key={product.id}>
                    {product.title}
                  </option>
                ))}
              </select>
            </Field>
            <button type="button" className="ad-button" onClick={editMain}>
              {main ? "Edit main product images & text" : "Add main product"}
            </button>
            <p className="ad-muted">
              Product and design changes apply to every guide shop.
            </p>
            <fieldset className="ad-fieldset">
              <legend>Products shown in all guide shops</legend>
              {available.map((product) => (
                <label className="ad-check" key={product.id}>
                  <input
                    type="checkbox"
                    checked={
                      !design?.productIds ||
                      design.productIds.includes(product.id)
                    }
                    onChange={(event) => {
                      const ids =
                        design?.productIds ?? available.map((item) => item.id);
                      change({
                        productIds: event.target.checked
                          ? [...new Set([...ids, product.id])]
                          : ids.filter((value) => value !== product.id),
                      });
                    }}
                  />
                  {product.title}
                </label>
              ))}
              {!available.length && (
                <p>Add an active product in Admin to show it here.</p>
              )}
            </fieldset>
            <div className="ad-dialog-actions">
              <button type="button" className="ad-button" onClick={close}>
                Cancel
              </button>
              <button className="ad-button ad-primary" type="submit">
                Save main product
              </button>
            </div>
          </form>
        </Modal>
      )}
      {editingProduct && (
        <ProductForm
          key={editingProduct === "new" ? "new" : editingProduct.id}
          shopOwner="platform"
          product={editingProduct === "new" ? null : editingProduct}
          onSave={saveEditedProduct}
          onClose={() => {
            setEditingProduct(null);
            setDraft(null);
          }}
        />
      )}
    </div>
  );
}
