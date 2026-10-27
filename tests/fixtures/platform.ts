import { initialPlatformState as emptyPlatformState } from "@/features/platform/initial-state";
import { demoProducts, demoGuides, demoAudit } from "./admin";
import { demoBankTransfers } from "./transfers";
import { defaultGuideShops } from "@/features/platform/shop-catalog";
export const initialPlatformState = {
  ...emptyPlatformState,
  products: demoProducts,
  guides: demoGuides,
  audit: demoAudit,
  transfers: demoBankTransfers,
  shops: defaultGuideShops,
  selectedGuide: demoGuides[0].id,
};
