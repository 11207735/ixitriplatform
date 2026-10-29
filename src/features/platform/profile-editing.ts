import type { PlatformState } from "./store";
import type { AdminGuide } from "@/features/admin/types";
import { validateApplication, type ApplicationInput } from "./applications";
import { isCatalogImageSource } from "@/features/products/images";

export function saveGuideShopProfile(
  state: PlatformState,
  id: string,
  input: unknown,
) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (key) => !["shopName", "profileImage", "bios"].includes(key),
    )
  )
    throw new Error(
      "Only shop name, profile photo and shop descriptions can be changed here.",
    );
  const { shopName, profileImage, bios } = input as Record<string, unknown>;
  if (
    bios !== undefined &&
    (!bios ||
      typeof bios !== "object" ||
      Array.isArray(bios) ||
      Object.entries(bios).some(
        ([key, value]) =>
          !["EN", "FR", "ES"].includes(key) ||
          typeof value !== "string" ||
          value.length > 500,
      ))
  )
    throw new Error(
      "Shop descriptions must use EN, FR or ES and be 500 characters or fewer.",
    );
  if (typeof shopName !== "string" || shopName.length > 100)
    throw new Error("Shop name must be 100 characters or fewer.");
  if (
    typeof profileImage !== "string" ||
    (profileImage !== "" && !isCatalogImageSource(profileImage))
  )
    throw new Error("Choose a valid PNG, JPEG or WebP profile photo.");
  return changeGuide(
    state,
    id,
    (guide) => ({
      ...guide,
      shopName: shopName.trim() || undefined,
      ...(bios === undefined ? {} : { bios: bios as AdminGuide["bios"] }),
      profileImage: profileImage || undefined,
      shopUpdatedAt: new Date().toISOString(),
    }),
    "Guide updated shop name and profile photo",
  );
}

function changeGuide(
  state: PlatformState,
  id: string,
  change: (guide: AdminGuide) => AdminGuide,
  action: string,
): PlatformState {
  const guide = state.guides.find((item) => item.id === id);
  if (!guide || guide.status !== "approved")
    throw new Error("Select an approved guide account.");
  const updated = change(guide);
  return {
    ...state,
    guides: state.guides.map((item) => (item.id === id ? updated : item)),
    audit: [
      {
        id: crypto.randomUUID(),
        action,
        entity: id,
        date: new Date().toISOString(),
        reason: action,
      },
      ...state.audit,
    ],
  };
}
export function requestProfileEditing(state: PlatformState, id: string) {
  const current = state.guides.find((guide) => guide.id === id);
  if (
    current?.profileEditStatus === "requested" ||
    current?.profileEditStatus === "approved"
  )
    return state;
  return changeGuide(
    state,
    id,
    (guide) => ({
      ...guide,
      profileEditStatus: "requested",
      profileEditRequestedAt: new Date().toISOString(),
      profileEditGrant: undefined,
    }),
    "Guide requested profile editing",
  );
}
export function reviewProfileEditing(
  state: PlatformState,
  id: string,
  approved: boolean,
) {
  return changeGuide(
    state,
    id,
    (guide) => ({
      ...guide,
      profileEditStatus: approved ? "approved" : "locked",
      profileEditGrant: approved ? crypto.randomUUID() : undefined,
    }),
    approved
      ? "Admin approved profile editing"
      : "Admin locked profile editing",
  );
}
export function saveGuideProfile(
  state: PlatformState,
  id: string,
  input: ApplicationInput & { editGrant?: string },
) {
  return changeGuide(
    state,
    id,
    (guide) => {
      if (
        guide.profileEditStatus !== "approved" ||
        !guide.profileEditGrant ||
        input.editGrant !== guide.profileEditGrant
      )
        throw new Error(
          "Your profile is locked. Request permission from Admin before editing.",
        );
      validateApplication(input);
      if (
        state.guides.some(
          (other) =>
            other.id !== id &&
            other.email.trim().toLowerCase() ===
              input.email.trim().toLowerCase(),
        )
      )
        throw new Error("This email address is already used by another guide.");
      return {
        ...guide,
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone!.trim(),
        city: input.city.trim(),
        area: input.area?.trim() ?? guide.area,
        language: input.language,
        payoutMethod: input.payoutMethod,
        bankAccountName:
          input.payoutMethod === "bank_transfer"
            ? input.bankAccountName!.trim()
            : undefined,
        rib:
          input.payoutMethod === "bank_transfer"
            ? input.rib!.replace(/\s/g, "")
            : undefined,
        profileEditStatus: "locked",
        profileEditGrant: undefined,
        profileUpdatedAt: new Date().toISOString(),
      };
    },
    "Guide updated approved profile",
  );
}
