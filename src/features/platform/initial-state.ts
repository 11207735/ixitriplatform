import { demoProducts, demoGuides, demoAudit } from "@/features/admin/fixtures";
import { defaultGuideShops } from "./shop-catalog";
import { demoBankTransfers } from "./transfer-fixtures";
import type { PlatformState } from "./store";

export const initialPlatformState: PlatformState = {
  sharedGuideShopInitialized: true,
  saleConfirmations: [],
  guideShopDefaultsInitialized: true,
  transferHistoryInitialized: true,
  transfers: demoBankTransfers,
  collections: [],
  shops: defaultGuideShops,
  products: demoProducts,
  guides: demoGuides,
  audit: demoAudit,
  gifts: [],
  messages: [],
  cards: {},
  settings: {
    name: "IXITRI",
    headline: "Stories. Memories. Beautiful Designs.",
    description:
      "Discover thoughtfully crafted scrapbooks, creative templates, personalized gifts, and wearable designs inspired by beautiful memories.",
    supportEmail: "",
  },
  presence: {},
  selectedGuide: demoGuides[0].id,
};
