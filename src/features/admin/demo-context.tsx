"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  usePlatform,
  updatePlatform,
  auditEntry,
  connectSharedAdmin,
  useAdminSyncStatus,
  retrySharedAdmin,
} from "@/features/platform/store";
import { saveSharedProduct } from "@/features/platform/shared-products";
import type { AdminProduct, AdminGuide, DemoAudit } from "./types";
interface DemoContext {
  shared: boolean;
  products: AdminProduct[];
  guides: AdminGuide[];
  audit: DemoAudit[];
  days: number;
  setDays: (days: number) => void;
  saveProduct: (product: AdminProduct) => void;
  deleteProduct: (id: string) => void;
  saveGuide: (guide: AdminGuide, reason: string) => void;
  notify: (text: string) => void;
  message: string;
  log: (action: string, entity: string, reason: string) => void;
}
const Context = createContext<DemoContext | null>(null);
export function AdminDemoProvider({
  children,
  shared = false,
}: {
  children: ReactNode;
  shared?: boolean;
}) {
  const sync = useAdminSyncStatus();
  useEffect(() => {
    if (shared) return connectSharedAdmin();
  }, [shared]);
  const { products, guides, audit } = usePlatform();
  const [days, setDays] = useState(30);
  const [message, setMessage] = useState("");
  function notify(text: string) {
    setMessage(text);
  }
  function log(action: string, entity: string, reason: string) {
    updatePlatform((s) => ({
      ...s,
      audit: [auditEntry(action, entity, reason), ...s.audit],
    }));
  }

  function saveProduct(input: AdminProduct) {
    const product = {
      ...input,
      localOnly: true,
      updatedAt: new Date().toISOString(),
    };
    updatePlatform((s) => saveSharedProduct(s, product));
    log(
      "product edited",
      product.id,
      "Shared product details updated across all guide shops.",
    );
    notify(
      shared
        ? "Product updated across guide shops. Check the server save status."
        : "Product saved locally in this browser.",
    );
  }
  function deleteProduct(id: string) {
    updatePlatform((s) => {
      const target = s.products.find((product) => product.id === id);
      const canonicalId = target?.sourceProductId ?? id;
      const removed = new Set(
        s.products
          .filter(
            (product) =>
              product.id === canonicalId ||
              product.sourceProductId === canonicalId,
          )
          .map((product) => product.id),
      );
      return {
        ...s,
        products: s.products.filter((product) => !removed.has(product.id)),
        collections: s.collections.map((collection) => ({
          ...collection,
          productIds: collection.productIds.filter(
            (productId) => !removed.has(productId),
          ),
        })),
        shops: Object.fromEntries(
          Object.entries(s.shops).map(([owner, shop]) => [
            owner,
            {
              ...shop,
              assignedProductIds: shop.assignedProductIds.filter(
                (productId) => !removed.has(productId),
              ),
              excludedProductIds: shop.excludedProductIds.filter(
                (productId) => !removed.has(productId),
              ),
              publishedProductIds: shop.publishedProductIds?.filter(
                (productId) => !removed.has(productId),
              ),
              design: shop.design
                ? {
                    ...shop.design,
                    mainProductId:
                      shop.design.mainProductId &&
                      removed.has(shop.design.mainProductId)
                        ? null
                        : shop.design.mainProductId,
                    productIds: shop.design.productIds?.filter(
                      (productId) => !removed.has(productId),
                    ),
                  }
                : undefined,
            },
          ]),
        ),
      };
    });
    log("product removed", id, "Removed from demo only.");
    notify("Product removed from the local catalog.");
  }
  function saveGuide(guide: AdminGuide, reason: string) {
    updatePlatform((s) => ({
      ...s,
      guides: s.guides.map((row) =>
        row.id === guide.id
          ? {
              ...row,
              name: guide.name,
              email: guide.email,
              language: guide.language,
              status: guide.status,
            }
          : row,
      ),
    }));
    log("guide edited", guide.id, reason);
    notify(
      shared
        ? "Guide updated. Check the server save status."
        : "Guide review saved locally. No production account was changed.",
    );
  }
  return (
    <Context.Provider
      value={{
        shared,
        products: products.filter((product) => !product.sourceProductId),
        guides,
        audit,
        days,
        setDays,
        saveProduct,
        deleteProduct,
        saveGuide,
        notify,
        message,
        log,
      }}
    >
      {shared && (
        <div
          className="ad-server-sync"
          role="status"
          data-sync-status={sync.status}
        >
          {sync.status === "saved"
            ? "All changes saved · guide shops are up to date"
            : sync.status === "saving"
              ? "Saving changes to guide shops…"
              : sync.status === "error"
                ? sync.error
                : "Loading shared workspace…"}
          {sync.status === "error" && (
            <>
              <button type="button" onClick={retrySharedAdmin}>
                Retry
              </button>
              <button type="button" onClick={() => location.reload()}>
                Reload workspace
              </button>
            </>
          )}
        </div>
      )}
      {!shared || sync.ready ? children : null}
    </Context.Provider>
  );
}
export function useAdminDemo() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("Admin components require AdminDemoProvider");
  return ctx;
}
