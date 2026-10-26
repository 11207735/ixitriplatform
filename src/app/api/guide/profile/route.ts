import { currentGuideId } from "@/features/guides/server-access";
import { sameOrigin } from "@/features/platform/admin-auth";
import {
  readSharedPlatform,
  saveSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import {
  requestProfileEditing,
  saveGuideProfile,
  saveGuideShopProfile,
} from "@/features/platform/profile-editing";
export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  return mutate(request, "request");
}
export async function PUT(request: Request) {
  return mutate(request, "account");
}
export async function PATCH(request: Request) {
  return mutate(request, "shop");
}
async function mutate(request: Request, mode: "request" | "account" | "shop") {
  if (!sameOrigin(request))
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers },
    );
  if (!sharedStorageEnabled())
    return Response.json(
      { error: "Shared storage unavailable." },
      { status: 503, headers },
    );
  const id = await currentGuideId();
  if (!id)
    return Response.json(
      { error: "Sign in to your guide account." },
      { status: 401, headers },
    );
  try {
    const body = await request.text();
    if (body.length > (mode === "shop" ? 3_010_000 : 6000))
      throw new Error("Profile details are too large.");
    const current = await readSharedPlatform();
    if (
      !current.state.guides.some(
        (guide) => guide.id === id && guide.status === "approved",
      )
    )
      return Response.json(
        { error: "Your guide account is not active." },
        { status: 403, headers },
      );
    if (mode === "account") {
      const guide = current.state.guides.find((item) => item.id === id)!;
      if (guide.profileEditStatus !== "approved")
        return Response.json(
          {
            error:
              "Your profile is locked. Request permission from Admin before editing.",
          },
          { status: 403, headers },
        );
    }
    const next =
      mode === "shop"
        ? saveGuideShopProfile(current.state, id, JSON.parse(body))
        : mode === "account"
          ? saveGuideProfile(current.state, id, JSON.parse(body))
          : requestProfileEditing(current.state, id);
    if (
      next !== current.state &&
      !(await saveSharedPlatform(next, current.revision))
    )
      return Response.json(
        { error: "Your profile changed. Try again." },
        { status: 409, headers },
      );
    return Response.json(
      { saved: mode !== "request", requested: mode === "request" },
      { headers },
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to update your profile.",
      },
      { status: 400, headers },
    );
  }
}
