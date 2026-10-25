"use client";
import { useState, type FormEvent } from "react";
import type { AdminLanguage, AdminProduct } from "../types";
import { useAdminDemo } from "../demo-context";
import { Field, Modal, BackendNotice } from "./primitives";
import { isCatalogImageSource } from "@/features/products/images";
import {
  isProductVideoSource,
  productPreviewVideo,
} from "@/features/products/preview-video";
import { validateEtsyListingUrl } from "@/features/storefront/rules";
import { ProductCover } from "./product-cover";
import { ImageUpload } from "@/features/platform/image-upload";
import {
  catalogCategories,
  type CatalogCategory,
  type CatalogImage,
} from "@/features/products/catalog";
import { newProductId } from "@/features/platform/shop-catalog";
function parseAmount(value: string) {
  return /^\d{1,6}(\.\d{1,2})?$/.test(value)
    ? Math.round(Number(value) * 100)
    : null;
}
export function ProductForm({
  product,
  onClose,
  shopOwner,
  onSave,
}: {
  product: AdminProduct | null;
  onClose: () => void;
  shopOwner?: string;
  onSave?: (product: AdminProduct) => void;
}) {
  const { products, guides, saveProduct, shared } = useAdminDemo();
  const [generatedId] = useState(() => (shopOwner ? newProductId() : ""));
  const [additionalImages, setAdditionalImages] = useState<
    (CatalogImage | null)[]
  >(() =>
    (product?.gallery ?? []).filter(
      (image) => image.src !== product?.image.src,
    ),
  );
  const [discountEnabled, setDiscountEnabled] = useState(
    !!product?.promotionalPrice,
  );
  const [discountMode, setDiscountMode] = useState("price");
  const [uploadedImage, setUploadedImage] = useState(
    product?.image.src.startsWith("data:") ? product.image.src : "",
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [cover, setCover] = useState(product?.cover ?? "terracotta");
  const [productType, setProductType] = useState<AdminProduct["productType"]>(
    product?.productType ?? "digital",
  );
  const [languages, setLanguages] = useState<AdminLanguage[]>(
    product?.languages ?? [
      guides.find((guide) => guide.id === shopOwner)?.language ?? "EN",
    ],
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const id = value("id"),
      title = value("title"),
      description = value("description"),
      etsyUrl = value("etsyUrl"),
      listing = value("listing"),
      currency = value("currency"),
      price = parseAmount(value("price")),
      etsyPrice = parseAmount(value("etsyPrice") || value("price")),
      promo = discountEnabled
        ? discountMode === "percent" && price !== null
          ? Math.round(price * (1 - Number(value("discountPercent")) / 100))
          : parseAmount(value("promo"))
        : null,
      commission = parseAmount(value("commission") || "0");
    const nextErrors: string[] = [];
    if (!/^IX-[A-Z0-9-]{3,30}$/.test(id))
      nextErrors.push(
        "Internal ID must start with IX- and contain 3–30 uppercase letters, digits or hyphens.",
      );
    if (products.some((p) => p.id === id && p.id !== product?.id))
      nextErrors.push("This product ID already exists in the demo.");
    if (title.length < 3 || title.length > 120)
      nextErrors.push("Title must be 3–120 characters.");
    if (description.length < 10 || description.length > 2000)
      nextErrors.push("Description must be 10–2,000 characters.");
    const imageSource =
      uploadedImage || value("imageSource") || `/admin/covers/${cover}.svg`;
    if (etsyUrl && !validateEtsyListingUrl(etsyUrl, listing || null))
      nextErrors.push(
        "Use an HTTPS Etsy listing URL with a matching optional numeric listing ID. Query parameters, fragments and credentials are not allowed.",
      );
    if (listing && !/^\d{1,30}$/.test(listing))
      nextErrors.push("Optional Etsy listing ID must contain only digits.");
    if (listing && !etsyUrl)
      nextErrors.push(
        "Provide a listing URL when assigning an Etsy listing ID.",
      );
    if (!isCatalogImageSource(imageSource))
      nextErrors.push(
        "Use a local public image path or an approved HTTPS image CDN reference.",
      );
    if (value("previewVideo") && !isProductVideoSource(value("previewVideo")))
      nextErrors.push(
        "Use a local MP4/WebM/MOV path or a direct HTTPS video URL.",
      );
    if (
      additionalImages.some(
        (image) => image && !isCatalogImageSource(image.src),
      )
    )
      nextErrors.push("An additional image reference is invalid.");
    if (
      discountEnabled &&
      discountMode === "percent" &&
      (!/^\d{1,2}(\.\d{1,2})?$/.test(value("discountPercent")) ||
        Number(value("discountPercent")) <= 0 ||
        Number(value("discountPercent")) >= 100)
    )
      nextErrors.push("Reduction must be above 0% and below 100%.");
    if (value("imageAlt").length > 200)
      nextErrors.push("Image description must be at most 200 characters.");
    if (price === null || price <= 0)
      nextErrors.push(
        "Normal price must be positive, with at most two decimals.",
      );
    if (etsyPrice === null || etsyPrice <= 0)
      nextErrors.push(
        "Etsy Price must be positive, with at most two decimals.",
      );
    if (
      discountEnabled &&
      (promo === null || promo <= 0 || price === null || promo >= price)
    )
      nextErrors.push(
        "Promotional display price must be positive and below normal price.",
      );
    if (
      commission === null ||
      commission < 0 ||
      commission > 1_000_000 ||
      etsyPrice === null ||
      (value("commissionCurrency") === currency && commission > etsyPrice)
    )
      nextErrors.push(
        "Fixed commission must be between 0 and 10,000, and no greater than the Etsy Price when both use the same currency.",
      );
    if (!["USD", "EUR", "MAD"].includes(currency))
      nextErrors.push("Choose a supported currency.");
    if (productType === "digital" && !languages.length)
      nextErrors.push("Select at least one language.");
    if (nextErrors.length) {
      setErrors(nextErrors);
      return;
    }
    try {
      const image: CatalogImage = {
        src: imageSource,
        alt: value("imageAlt") || `${title} — product image`,
        kind: uploadedImage
          ? "catalog_photo"
          : (value("imageKind") as CatalogImage["kind"]),
        ...(product?.image.src === imageSource && product.image.crop
          ? { crop: product.image.crop }
          : {}),
        ...(product?.image.src === imageSource && product.image.position
          ? { position: product.image.position }
          : {}),
      };
      (onSave ?? saveProduct)({
        ...(product
          ? {
              publicCollection: product.publicCollection,
              slug: product.slug,
              featured: product.featured,
              destinations: product.destinations,
              imageRatio: product.imageRatio,
              discoveryCategory: product.discoveryCategory,
              subtitle: product.subtitle,
              rating: product.rating,
              ratingVerified: product.ratingVerified,
              reviewCount: product.reviewCount,
              categoryImage:
                product.image.src === imageSource
                  ? product.categoryImage
                  : undefined,
            }
          : {}),
        id,
        shopOwner: product ? product.shopOwner : shopOwner,
        publicCollection:
          !shopOwner || shopOwner === "platform"
            ? data.get("publicCollection") === "on"
            : product
              ? product.publicCollection
              : false,
        featured:
          !shopOwner || shopOwner === "platform"
            ? data.get("featured") === "on"
            : product
              ? product.featured
              : false,
        localOnly: true,
        discoveryCategory:
          product?.category === value("category")
            ? product.discoveryCategory
            : value("category"),
        slug:
          product?.slug ??
          `${title
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")}-${id.toLowerCase()}`,
        productType,
        previewVideo: value("previewVideo") || null,
        image,
        gallery: [
          image,
          ...additionalImages.filter(
            (entry): entry is CatalogImage =>
              !!entry && entry.src !== imageSource,
          ),
        ],
        translations:
          product?.title === title && product.description === description
            ? product.translations
            : undefined,
        createdAt: product?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        title,
        description,
        category: value("category") as CatalogCategory,
        etsyUrl: etsyUrl || null,
        etsyListingId: listing || null,
        cover,
        price: { amountMinor: price!, currency },
        etsyPrice: { amountMinor: etsyPrice!, currency },
        promotionalPrice:
          promo === null ? null : { amountMinor: promo, currency },
        commission: {
          amountMinor: commission!,
          currency: value("commissionCurrency"),
        },
        languages,
        status: value("status") as AdminProduct["status"],
      });
      onClose();
    } catch {
      setErrors([
        "Browser storage is full or unavailable. Remove an image or free storage and try again.",
      ]);
    }
  }
  return (
    <Modal
      title={
        shopOwner || shared
          ? product
            ? "Edit product"
            : "Add product"
          : product
            ? "Edit demo product"
            : "Add demo product"
      }
      onClose={onClose}
      wide
    >
      <BackendNotice>
        Display settings only. Local prices do not change Etsy checkout prices
        or prove a coupon exists.
      </BackendNotice>
      <form onSubmit={submit} className="ad-form">
        {errors.length > 0 && (
          <div className="ad-form-error" role="alert">
            <strong>Please check the product details.</strong>
            <ul>
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="ad-form-grid">
          <Field label="Internal product ID">
            <input
              name="id"
              required
              readOnly={!!product}
              defaultValue={product?.id ?? generatedId}
              placeholder="IX-P007"
            />
          </Field>
          <Field
            label="Status"
            hint="Active products appear in shops. Choose Inactive to keep a product hidden."
          >
            <select name="status" defaultValue={product?.status ?? "active"}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
          <Field label="Product type">
            <select
              value={productType}
              onChange={(e) =>
                setProductType(e.target.value as AdminProduct["productType"])
              }
            >
              <option value="digital">Digital Download</option>
              <option value="physical">Physical Item</option>
            </select>
          </Field>
          <Field label="Product title">
            <input
              name="title"
              required
              minLength={3}
              maxLength={120}
              defaultValue={product?.title}
            />
          </Field>
          <Field label="Cover artwork">
            <select value={cover} onChange={(e) => setCover(e.target.value)}>
              {["terracotta", "sage", "blue", "sand"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="ad-cover-selector">
          <ProductCover cover={cover} title="Selected" />
          <p>
            Local cover artwork. Upload an image below to replace this artwork.
          </p>
        </div>
        <ImageUpload
          value={uploadedImage}
          onChange={setUploadedImage}
          label="Add product image from device"
        />
        <div className="ad-gallery-editor">
          <h3>Product images</h3>
          <p className="ad-muted">
            The main image is the cover. Add up to five more images for the
            gallery.
          </p>
          {additionalImages.map((image, index) => (
            <div key={index}>
              <ImageUpload
                label={`Additional product image ${index + 1}`}
                value={image?.src ?? ""}
                onChange={(src) =>
                  setAdditionalImages((images) =>
                    images.map((entry, item) =>
                      item === index
                        ? src
                          ? {
                              src,
                              alt: `${product?.title ?? "Product"} — image ${index + 2}`,
                              kind: "catalog_photo",
                            }
                          : null
                        : entry,
                    ),
                  )
                }
              />
              <button
                className="ad-button ad-small-button"
                type="button"
                onClick={() =>
                  setAdditionalImages((images) =>
                    images.filter((_, item) => item !== index),
                  )
                }
              >
                Remove image slot {index + 1}
              </button>
            </div>
          ))}
          {additionalImages.length < 5 && (
            <button
              type="button"
              className="ad-button"
              onClick={() => setAdditionalImages((images) => [...images, null])}
            >
              Add another image
            </button>
          )}
        </div>
        <div className="ad-form-grid">
          <Field
            label="Product image reference"
            hint="Optional local /public path or HTTPS i.etsystatic.com, images.unsplash.com or images.pexels.com reference. Or use the upload button above."
          >
            <input
              name="imageSource"
              defaultValue={
                product?.image.src.startsWith("data:") ? "" : product?.image.src
              }
              placeholder={`/admin/covers/${cover}.svg`}
            />
          </Field>
          <Field label="Image description">
            <input
              name="imageAlt"
              maxLength={200}
              defaultValue={product?.image.alt}
              placeholder="Describe the product image"
            />
          </Field>
          <Field label="Image provenance">
            <select
              name="imageKind"
              defaultValue={product?.image.kind ?? "illustration"}
            >
              <option value="illustration">Illustrative artwork</option>
              <option value="generated_photo">AI-generated sample photo</option>
              <option value="catalog_photo">Catalog photo reference</option>
            </select>
          </Field>
        </div>
        <Field
          label="Product preview video"
          hint="Direct HTTPS video URL or local MP4/WebM/MOV path. Shown in the shop’s vertical reel player."
        >
          <input
            name="previewVideo"
            defaultValue={product ? (productPreviewVideo(product) ?? "") : ""}
            placeholder="/storefront/previews/product.mp4"
          />
        </Field>
        <Field label="Product category">
          <select
            name="category"
            defaultValue={product?.category ?? "Scrapbook Styles"}
          >
            {catalogCategories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </Field>
        <Field label="Description">
          <textarea
            name="description"
            required
            minLength={10}
            maxLength={2000}
            rows={3}
            defaultValue={product?.description}
          />
        </Field>
        <div className="ad-form-grid">
          <Field
            label="Etsy listing URL"
            hint="Optional until a real Etsy listing is supplied. Saving a URL never approves it for public redirects."
          >
            <input
              type="url"
              name="etsyUrl"
              defaultValue={product?.etsyUrl ?? ""}
              placeholder="https://www.etsy.com/listing/123456789/title"
            />
          </Field>
          <Field label="Etsy listing ID (optional)">
            <input
              name="listing"
              inputMode="numeric"
              defaultValue={product?.etsyListingId ?? ""}
            />
          </Field>
        </div>
        <label className="ad-check">
          <input
            type="checkbox"
            checked={discountEnabled}
            onChange={(event) => setDiscountEnabled(event.target.checked)}
          />
          Apply a reduction (optional)
        </label>
        {discountEnabled && (
          <div className="ad-form-grid">
            <Field label="Reduction type">
              <select
                value={discountMode}
                onChange={(event) => setDiscountMode(event.target.value)}
              >
                <option value="price">Set a sale price</option>
                <option value="percent">Percentage off</option>
              </select>
            </Field>
            {discountMode === "percent" && (
              <Field label="Reduction (%)">
                <input
                  name="discountPercent"
                  inputMode="decimal"
                  required
                  placeholder="10"
                />
              </Field>
            )}
          </div>
        )}
        <div className="ad-form-grid ad-form-three">
          <Field label="Normal display price">
            <input
              name="price"
              inputMode="decimal"
              required
              defaultValue={
                product ? String(product.price.amountMinor / 100) : ""
              }
              placeholder="12.00"
            />
          </Field>
          <Field label="Promotional display price">
            <input
              name="promo"
              disabled={!discountEnabled || discountMode !== "price"}
              required={discountEnabled && discountMode === "price"}
              inputMode="decimal"
              defaultValue={
                product?.promotionalPrice
                  ? String(product.promotionalPrice.amountMinor / 100)
                  : ""
              }
              placeholder="Optional"
            />
          </Field>
          <Field label="Currency">
            <select
              name="currency"
              defaultValue={product?.price.currency ?? "USD"}
            >
              {["USD", "EUR", "MAD"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field
          label="Etsy Price"
          hint="Original listing price on Etsy, before shop reductions. Defaults to the normal display price for new products."
        >
          <input
            name="etsyPrice"
            inputMode="decimal"
            defaultValue={
              product
                ? String((product.etsyPrice ?? product.price).amountMinor / 100)
                : ""
            }
            placeholder="Original Etsy listing price"
          />
        </Field>
        <Field
          label="Fixed Commission Amount"
          hint="Fixed payout per eligible product sale in the commission currency. Reductions do not change this amount."
        >
          <input
            name="commission"
            inputMode="decimal"
            defaultValue={
              product ? String(product.commission.amountMinor / 100) : "5.00"
            }
            placeholder="3.00"
          />
        </Field>
        <Field label="Commission currency">
          <select
            name="commissionCurrency"
            defaultValue={product?.commission.currency ?? "USD"}
          >
            {["USD", "EUR", "MAD"].map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </Field>
        <fieldset className="ad-fieldset">
          <legend>Product languages</legend>
          <p className="ad-muted">
            Digital products require a language. Leave all unchecked for a
            language-independent physical item.
          </p>
          {(["EN", "FR", "ES"] as const).map((lang) => (
            <label className="ad-check" key={lang}>
              <input
                type="checkbox"
                checked={languages.includes(lang)}
                onChange={(e) =>
                  setLanguages((values) =>
                    e.target.checked
                      ? [...values, lang]
                      : values.filter((v) => v !== lang),
                  )
                }
              />
              {lang}
            </label>
          ))}
        </fieldset>
        {(!shopOwner || shopOwner === "platform") && (
          <>
            <label className="ad-check">
              <input
                name="publicCollection"
                type="checkbox"
                defaultChecked={
                  product?.publicCollection ?? shopOwner === "platform"
                }
              />
              Show in the platform collection
            </label>
            <label className="ad-check">
              <input
                name="featured"
                type="checkbox"
                defaultChecked={product?.featured ?? false}
              />
              Feature on the homepage
            </label>
          </>
        )}
        <div className="ad-dialog-actions">
          <button type="button" className="ad-button" onClick={onClose}>
            Cancel
          </button>
          <button className="ad-button ad-primary" type="submit">
            {shopOwner || shared ? "Save product" : "Save demo product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
