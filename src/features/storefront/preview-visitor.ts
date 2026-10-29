import "server-only";
import { isAdminAuthenticated } from "@/features/platform/admin-auth";
import { currentGuideId } from "@/features/guides/server-access";

/** All authenticated guide browsing and Admin previews are private activity. */
export async function isPreviewVisitor() {
  return (await isAdminAuthenticated()) || !!(await currentGuideId());
}
