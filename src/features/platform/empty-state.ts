import type { PlatformState } from "./store";

export const emptyPlatformState: PlatformState = {
  sharedGuideShopInitialized: true,
  saleConfirmations: [],
  guideShopDefaultsInitialized: true,
  transferHistoryInitialized: true,
  transfers: [],
  collections: [],
  shops: {},
  products: [],
  guides: [],
  audit: [],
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
  selectedGuide: "",
};
