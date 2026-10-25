"use client";

import { useState, type FormEvent } from "react";
import type { AdminGuide } from "@/features/admin/types";
import { useSharedGuideMode } from "@/features/platform/guide-context";
import { ImageUpload } from "@/features/platform/image-upload";
import { saveGuideShopProfile } from "@/features/platform/profile-editing";
import { updatePlatform } from "@/features/platform/store";
import {
  Feedback,
  PartnerField,
  PartnerPanel,
} from "@/features/partners/components/primitives";
import { getGuideFirstName } from "../shop-profile";

export function ShopProfileEditor({ guide }: { guide: AdminGuide }) {
  const shared = useSharedGuideMode();
  const [photo, setPhoto] = useState(guide.profileImage ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const input = {
      shopName: String(new FormData(event.currentTarget).get("shopName") ?? ""),
      profileImage: photo,
    };
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (shared) {
        const response = await fetch("/api/guide/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        window.dispatchEvent(new Event("ixitri-guide-refresh"));
      } else {
        updatePlatform((state) => saveGuideShopProfile(state, guide.id, input));
      }
      setMessage(
        shared
          ? "Shop name and profile photo saved. Your changes are live."
          : "Shop name and profile photo saved in this browser.",
      );
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PartnerPanel
      title="Shop name & profile photo"
      description="Update your shop name and photo anytime, without Admin permission. Your photo appears on your profile and guide shop."
    >
      <form className="pk-form pk-form-padded" onSubmit={submit}>
        {error && (
          <p className="pk-error" role="alert">
            {error}
          </p>
        )}
        {message && <Feedback>{message}</Feedback>}
        <fieldset
          className="gd-profile-fields"
          disabled={busy || guide.status !== "approved"}
        >
          <PartnerField
            label="Shop Name"
            hint={`Default: ${getGuideFirstName(guide.name)}. Leave empty to use your first name.`}
          >
            <input
              name="shopName"
              maxLength={100}
              defaultValue={guide.shopName ?? ""}
              placeholder={getGuideFirstName(guide.name)}
            />
          </PartnerField>
          <ImageUpload
            label="Upload profile photo"
            value={photo}
            onChange={setPhoto}
            hint="PNG, JPEG or WebP, up to 10 MB. Save to update your profile and shop."
          />
          <div className="pk-form-actions">
            <button type="submit" className="pk-button pk-primary">
              {busy ? "Saving…" : "Save shop profile"}
            </button>
          </div>
        </fieldset>
      </form>
    </PartnerPanel>
  );
}
