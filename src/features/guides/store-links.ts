import { demoGuides } from "@/features/admin/fixtures";
import type { AdminGuide } from "@/features/admin/types";
import { normalizeGuideCode } from "@/features/referrals/codes";
import type { GuideProfile } from "./types";
/** Input comes from the guide identity boundary, never an account ID in request/search params. */
export function getGuideStorePath(
  guide: Pick<GuideProfile, "status" | "referralCode" | "promoCode">,
) {
  const code = normalizeGuideCode(guide.referralCode);
  return guide.status === "approved" &&
    code === guide.referralCode &&
    guide.promoCode === code
    ? `/r/${code}`
    : null;
}

/** Browser-created guides use the existing local storefront preview. */
export function getGuideSharingPath(guide: Pick<AdminGuide, "id" | "code">) {
  return demoGuides.some((row) => row.code === guide.code)
    ? `/r/${encodeURIComponent(guide.code)}`
    : `/preview/shops/${encodeURIComponent(guide.id)}`;
}
