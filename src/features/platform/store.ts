"use client";
import { useContext, useSyncExternalStore } from "react";
import { GuidePlatformContext } from "./guide-context";
import { demoProducts } from "@/features/admin/fixtures";
import { initialPlatformState as initial } from "./initial-state";
import {
  defaultGuideShops,
  type ShopCollection,
  type ShopSettings,
} from "./shop-catalog";
import {
  createApplication,
  generateVerificationCode,
  verificationStopped,
  verificationStoppedMessage,
  type ApplicationInput,
} from "./applications";
import { normalizeSharedProducts } from "./shared-products";
import { expireMessageHistory } from "./message-retention";
export { generateVerificationCode } from "./applications";
import type { BankTransfer } from "./transfers";
import type { SaleConfirmation } from "./sale-confirmations";
import { demoBankTransfers } from "./transfer-fixtures";
import { guideShopProducts } from "@/features/products/guide-shop-defaults";
import type {
  AdminGuide,
  AdminProduct,
  DemoAudit,
} from "@/features/admin/types";

export type Gift = {
  id: string;
  title: string;
  period: "week" | "month" | "year";
  start: string;
  end: string;
  rules: string;
  active: boolean;
};
export type AdminMessage = {
  pinned?: boolean;
  kind?: "message" | "transfer" | "sale";
  link?: string;
  linkLabel?: string;
  saleConfirmationId?: string;
  id: string;
  title: string;
  body: string;
  recipients: "all" | string[];
  date: string;
};
export type CardDesign = {
  title: string;
  subtitle: string;
  color: string;
  artwork: string;
  enabled: boolean;
};
export type PlatformSettings = {
  name: string;
  headline: string;
  description: string;
  supportEmail: string;
};
export type PlatformState = {
  sharedGuideShopInitialized?: boolean;
  saleConfirmations?: SaleConfirmation[];
  messageDismissals?: Record<string, Record<string, string>>;
  preferences?: {
    platform?: Record<string, string>;
    profile?: Record<string, string>;
  };
  guideShopDefaultsInitialized: boolean;
  transferHistoryInitialized: boolean;
  transfers: BankTransfer[];
  collections: ShopCollection[];
  shops: Record<string, ShopSettings>;
  products: AdminProduct[];
  guides: AdminGuide[];
  audit: DemoAudit[];
  gifts: Gift[];
  messages: AdminMessage[];
  cards: Record<string, CardDesign>;
  settings: PlatformSettings;
  presence: Record<string, Record<string, number>>;
  selectedGuide: string;
};

const key = "ixitri-platform-demo-v1";
let cachedRaw: string | null | undefined;
let cached = initial;
const listeners = new Set<() => void>();
let remoteState: PlatformState | undefined;
let remoteRevision = 0;
let remoteUsers = 0;
let dirty = false;
let saving = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let polling: ReturnType<typeof setInterval> | undefined;
type SyncState = {
  status: "local" | "loading" | "saving" | "saved" | "error";
  error?: string;
  ready?: boolean;
};
let syncState: SyncState = { status: "local" };
const syncListeners = new Set<() => void>();
const localSyncState: SyncState = { status: "local" };
function syncStatus(next: SyncState) {
  syncState = { ...next, ready: !!remoteState };
  syncListeners.forEach((listener) => listener());
}
export function useAdminSyncStatus() {
  return useSyncExternalStore(
    (listener) => {
      syncListeners.add(listener);
      return () => {
        syncListeners.delete(listener);
      };
    },
    () => syncState,
    () => localSyncState,
  );
}
export async function refreshSharedAdmin() {
  if (dirty || saving || syncState.status === "error") return;
  try {
    const response = await fetch("/api/admin/platform", { cache: "no-store" });
    if (!response.ok)
      throw new Error(
        "Admin connection expired or unavailable. Sign in again or retry.",
      );
    const snapshot = await response.json();
    if (!remoteUsers || dirty || saving) return;
    // Retain the first authenticated owner's existing browser workspace.
    if (snapshot.revision === 1 && !remoteState && localStorage.getItem(key)) {
      remoteState = read();
      remoteRevision = snapshot.revision;
      dirty = true;
      syncStatus({ status: "saving" });
      listeners.forEach((listener) => listener());
      void saveSharedAdmin();
      return;
    }
    if (snapshot.revision > remoteRevision || !remoteState) {
      remoteState = snapshot.state;
      remoteRevision = snapshot.revision;
      listeners.forEach((listener) => listener());
    }
    syncStatus({ status: "saved" });
  } catch (error) {
    syncStatus({
      status: "error",
      error:
        error instanceof Error
          ? error.message
          : "Could not load shared settings.",
    });
  }
}
export async function flushSharedAdmin() {
  clearTimeout(saveTimer);
  const deadline = Date.now() + 15000;
  while (dirty || saving) {
    if (syncState.status === "error")
      throw new Error(
        syncState.error ||
          "Save the current workspace before confirming sales.",
      );
    if (Date.now() > deadline)
      throw new Error("The server is still saving. Try again shortly.");
    if (dirty && !saving) await saveSharedAdmin();
    else await new Promise((resolve) => setTimeout(resolve, 30));
  }
}
async function saveSharedAdmin() {
  if (saving || !dirty || !remoteState) return;
  saving = true;
  dirty = false;
  const state = remoteState;
  try {
    const response = await fetch("/api/admin/platform", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision: remoteRevision, state }),
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Could not save to the server.");
    remoteRevision = result.revision;
    syncStatus({ status: dirty ? "saving" : "saved" });
  } catch (error) {
    dirty = true;
    syncStatus({
      status: "error",
      error:
        error instanceof Error
          ? error.message
          : "Could not save to the server.",
    });
  } finally {
    saving = false;
    if (dirty && syncState.status !== "error") void saveSharedAdmin();
  }
}
export function retrySharedAdmin() {
  syncStatus({ status: dirty ? "saving" : "loading" });
  if (dirty) void saveSharedAdmin();
  else void refreshSharedAdmin();
}
export function connectSharedAdmin() {
  remoteUsers++;
  if (remoteUsers === 1) {
    syncStatus({ status: "loading" });
    void refreshSharedAdmin();
    polling = setInterval(() => {
      void refreshSharedAdmin();
    }, 2000);
  }
  const protectUnsaved = (event: BeforeUnloadEvent) => {
    if (dirty || saving) event.preventDefault();
  };
  window.addEventListener("beforeunload", protectUnsaved);
  return () => {
    remoteUsers--;
    window.removeEventListener("beforeunload", protectUnsaved);
    if (!remoteUsers) {
      clearInterval(polling);
      // Finish writes already requested before leaving the editor.
      if (dirty && syncState.status !== "error") void saveSharedAdmin();
    }
  };
}
function read() {
  if (remoteUsers && remoteState) return remoteState;
  if (typeof window === "undefined") return initial;
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return initial;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const saved = raw ? JSON.parse(raw) : {};
      cached = {
        ...initial,
        ...saved,
        sharedGuideShopInitialized: saved.sharedGuideShopInitialized === true,
        // Seed older workspaces once, preserving edits, exclusions, and later deletions.
        products: saved.guideShopDefaultsInitialized
          ? (saved.products ?? demoProducts)
          : [
              ...guideShopProducts.filter(
                (product) =>
                  !saved.products?.some(
                    (item: AdminProduct) => item.id === product.id,
                  ),
              ),
              ...(saved.products ??
                demoProducts.filter(
                  (product) =>
                    !guideShopProducts.some((item) => item.id === product.id),
                )),
            ],
        guideShopDefaultsInitialized: true,
        collections: saved.collections ?? [],
        shops: { ...defaultGuideShops, ...saved.shops },
        // Add examples to older empty previews once; preserve saved histories.
        transfers: saved.transferHistoryInitialized
          ? (saved.transfers ?? [])
          : saved.transfers?.length
            ? saved.transfers
            : demoBankTransfers,
        transferHistoryInitialized: true,
      };
    } catch {
      cached = initial;
    }
  }
  const cleaned = normalizeSharedProducts(expireMessageHistory(cached));
  if (cleaned !== cached) {
    cached = cleaned;
    localStorage.setItem(key, JSON.stringify(cached));
    cachedRaw = localStorage.getItem(key);
  }
  return cached;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  const timer = setInterval(listener, 30000);
  return () => {
    listeners.delete(listener);
    clearInterval(timer);
    window.removeEventListener("storage", onStorage);
  };
}
export function usePlatform() {
  const guideState = useContext(GuidePlatformContext);
  const state = useSyncExternalStore(subscribe, read, () => initial);
  return guideState ?? state;
}
export function updatePlatform(
  change: (state: PlatformState) => PlatformState,
) {
  const next = normalizeSharedProducts(expireMessageHistory(change(read())));
  if (remoteUsers) {
    if (!remoteState) throw new Error("Wait for the Admin workspace to load.");
    remoteState = next;
    dirty = true;
    syncStatus({ status: "saving" });
    listeners.forEach((listener) => listener());
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      void saveSharedAdmin();
    }, 150);
    return;
  }
  localStorage.setItem(key, JSON.stringify(next));
  cachedRaw = undefined;
  listeners.forEach((listener) => listener());
}
export function auditEntry(
  action: string,
  entity: string,
  reason: string,
): DemoAudit {
  return {
    id: crypto.randomUUID(),
    action: `Local: ${action}`,
    entity,
    reason,
    date: new Date().toISOString(),
  };
}
export function addApplication(input: ApplicationInput) {
  const guide = createApplication(input, read().guides);
  updatePlatform((state) => ({
    ...state,
    guides: [guide, ...state.guides],
    selectedGuide: guide.id,
    audit: [
      auditEntry("guide application", guide.id, "Pending administrator review"),
      ...state.audit,
    ],
  }));
  return guide.id;
}
export function resetGuideVerification(id: string) {
  updatePlatform((state) => {
    const guide = state.guides.find((item) => item.id === id);
    if (!guide || guide.status !== "pending")
      throw new Error("Select a pending guide application.");
    const code = generateVerificationCode(
      state.guides.map((item) => item.verificationCode ?? ""),
    );
    return {
      ...state,
      guides: state.guides.map((item) =>
        item.id === id
          ? { ...item, verificationCode: code, verificationAttempts: 0 }
          : item,
      ),
      audit: [
        auditEntry(
          "verification reset",
          id,
          "Administrator enabled three new attempts with a new code",
        ),
        ...state.audit,
      ],
    };
  });
}
export function ensureApplicationCodes() {
  if (
    !read().guides.some(
      (guide) => guide.status === "pending" && !guide.verificationCode,
    )
  )
    return;
  updatePlatform((state) => {
    const used = state.guides.map((guide) => guide.verificationCode ?? "");
    return {
      ...state,
      guides: state.guides.map((guide) => {
        if (guide.status !== "pending" || guide.verificationCode) return guide;
        const verificationCode = generateVerificationCode(used);
        used.push(verificationCode);
        return { ...guide, verificationCode, verificationAttempts: 0 };
      }),
    };
  });
}
export function reviewGuideApplication(
  id: string,
  status: "approved" | "rejected",
) {
  updatePlatform((state) => {
    const guide = state.guides.find((item) => item.id === id);
    if (!guide || guide.status !== "pending")
      throw new Error("This application is no longer pending review.");
    return {
      ...state,
      guides: state.guides.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              verificationCode: undefined,
              approvedAt:
                status === "approved" ? new Date().toISOString() : undefined,
            }
          : item,
      ),
      audit: [
        auditEntry(
          `application ${status}`,
          id,
          "Administrator reviewed the guide application",
        ),
        ...state.audit,
      ],
    };
  });
}
export function verifyGuideApplication(id: string, code: string) {
  const guide = read().guides.find((item) => item.id === id);
  if (!guide || guide.status !== "pending")
    throw new Error("This application is not pending verification.");
  if (verificationStopped(guide))
    throw new Error(verificationStoppedMessage(guide.name));
  if (!/^\d{6}$/.test(code.trim()) || code.trim() !== guide.verificationCode) {
    updatePlatform((state) => ({
      ...state,
      guides: state.guides.map((item) =>
        item.id === id
          ? {
              ...item,
              verificationAttempts: (item.verificationAttempts ?? 0) + 1,
            }
          : item,
      ),
    }));
    throw new Error(
      (guide.verificationAttempts ?? 0) + 1 >= 3
        ? verificationStoppedMessage(guide.name)
        : "The verification code does not match. Check the code from IXITRI Support.",
    );
  }
  updatePlatform((state) => ({
    ...state,
    selectedGuide: id,
    guides: state.guides.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "approved",
            verificationCode: undefined,
            verifiedAt: new Date().toISOString(),
          }
        : item,
    ),
    audit: [
      auditEntry(
        "WhatsApp code verified",
        id,
        "Guide activated in the local preview",
      ),
      ...state.audit,
    ],
  }));
}
export function openGuideAccount(email: string) {
  const guide = read().guides.find(
    (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!guide || guide.status !== "approved")
    throw new Error(
      "Your guide account must be verified or approved before it can be opened.",
    );
  updatePlatform((state) => ({ ...state, selectedGuide: guide.id }));
}
export const defaultCard: CardDesign = {
  title: "Create something worth keeping.",
  subtitle: "Scan to explore IXITRI digital designs.",
  color: "#143e32",
  artwork: "",
  enabled: true,
};
export function guideOnline(state: PlatformState, id: string, now: number) {
  return Object.values(state.presence[id] ?? {}).some(
    (seen) => now - seen < 45000,
  );
}
