import "server-only";
import { isAdminAuthenticated } from "@/features/platform/admin-auth";
import { currentGuideId } from "@/features/guides/server-access";
import { previewTraffic } from "./traffic-requests";

/** All authenticated guide browsing and Admin previews are private activity. */
export async function isPreviewVisitor(request?: Request) {
  return (
    (request && previewTraffic(request)) ||
    (await isAdminAuthenticated()) ||
    !!(await currentGuideId())
  );
}
