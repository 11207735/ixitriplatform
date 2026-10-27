import type { PlatformState } from "./store";

export const initialPlatformState: PlatformState = {
  sharedGuideShopInitialized: true,
  saleConfirmations: [],
  orderReviews: [],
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
