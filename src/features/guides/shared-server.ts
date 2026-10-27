import "server-only";
import { currentGuideId } from "./server-access";
import { isAdminAuthenticated } from "@/features/platform/admin-auth";
import { readSharedPlatform } from "@/features/platform/server-database";
import { getShopProducts } from "@/features/platform/shop-catalog";
import type { PlatformState } from "@/features/platform/store";

export async function getPrivateGuideSnapshot() {
  const { state, revision } = await readSharedPlatform();
  const sessionGuide = await currentGuideId();
  const admin = !sessionGuide && (await isAdminAuthenticated());
  const id = sessionGuide ?? (admin ? state.selectedGuide : null);
  const guide = state.guides.find(
    (item) => item.id === id && item.status === "approved",
  );
  if (!guide) return null;
  const profile = {
    ...guide,
    verificationCode: undefined,
    verificationAttempts: undefined,
  };
  const snapshot: PlatformState = {
    sharedGuideShopInitialized: true,
    guideShopDefaultsInitialized: true,
    transferHistoryInitialized: true,
    gifts: state.gifts,
    settings: state.settings,
    guides: [profile],
    selectedGuide: guide.id,
    products: getShopProducts(state, guide.id),
    shops: state.shops.platform ? { platform: state.shops.platform } : {},
    collections: state.collections.filter(
      (collection) => collection.owner === "platform",
    ),
    messageDismissals: {
      [guide.id]: state.messageDismissals?.[guide.id] ?? {},
    },
    messages: state.messages
      .filter(
        (message) =>
          message.recipients === "all" || message.recipients.includes(guide.id),
      )
      .map((message) => ({ ...message, recipients: [guide.id] })),
    transfers: state.transfers.filter(
      (transfer) => transfer.guideId === guide.id,
    ),
    saleConfirmations: (state.saleConfirmations ?? [])
      .filter((sale) => sale.guideId === guide.id)
      .map(({ purchaseEvidence: _purchaseEvidence, ...sale }) => sale),
    cards: state.cards[guide.id] ? { [guide.id]: state.cards[guide.id] } : {},
    audit: [],
    presence: {},
    preferences: undefined,
  };
  return { revision, state: snapshot };
}
