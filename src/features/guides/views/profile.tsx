"use client";
import { usePlatform, updatePlatform } from "@/features/platform/store";
import {
  requestProfileEditing,
  saveGuideProfile,
} from "@/features/platform/profile-editing";
import { GuideProfilePreview } from "@/features/platform/guide-updates";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { getGuideSharingPath } from "../store-links";
import { Store, ArrowUpRight } from "lucide-react";
import type { AdminGuide } from "@/features/admin/types";
import type { GuidePayoutMethod } from "../types";
import {
  PartnerPanel,
  PartnerField,
  PartnerBadge,
  Feedback,
} from "@/features/partners/components/primitives";
import { PayoutDetails } from "@/features/partners/components/auth-form";
import { useSharedGuideMode } from "@/features/platform/guide-context";
import { ShopProfileEditor } from "../components/shop-profile-editor";
export function GuideProfileSettings() {
  const state = usePlatform();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  return <ProfileEditor key={guide.id} guide={guide} />;
}
function ProfileEditor({ guide }: { guide: AdminGuide }) {
  const shared = useSharedGuideMode();
  const unlocked = guide.profileEditStatus === "approved";
  const [busy, setBusy] = useState(false);
  async function requestAccess() {
    setBusy(true);
    setError("");
    try {
      if (shared) {
        const response = await fetch("/api/guide/profile", { method: "POST" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        window.dispatchEvent(new Event("ixitri-guide-refresh"));
      } else updatePlatform((state) => requestProfileEditing(state, guide.id));
      setMessage(
        "Request sent. Admin will review your profile editing request.",
      );
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const [method, setMethod] = useState<GuidePayoutMethod>(
    (guide.payoutMethod as GuidePayoutMethod) ?? "bank_transfer",
  );
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!unlocked || busy) return;
    const data = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    const input = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim(),
      city: String(data.get("city") ?? "").trim(),
      area: String(data.get("area") ?? "").trim(),
      language: String(data.get("language")) as AdminGuide["language"],
      payoutMethod: method,
      bankAccountName: String(data.get("bankAccountName") ?? ""),
      rib: String(data.get("rib") ?? ""),
      editGrant: guide.profileEditGrant,
    };
    try {
      if (shared) {
        const response = await fetch("/api/guide/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        window.dispatchEvent(new Event("ixitri-guide-refresh"));
      } else
        updatePlatform((state) => saveGuideProfile(state, guide.id, input));
      setMessage(
        shared
          ? "Profile saved. Your changes are live and your profile is locked again."
          : "Profile saved in this browser. Your profile is locked again.",
      );
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="gd-subpage gd-profile">
      <p className="gd-kicker">YOUR ACCOUNT, IN ONE PLACE</p>
      <h1>Edit Profile</h1>
      <p>
        {unlocked
          ? "Admin has unlocked your account details. Save your changes below."
          : "Your account and payout details are locked. Shop name and profile photo can be updated anytime."}
      </p>
      {guide.status === "approved" ? (
        <div className="gd-account-store gd-transfer-card">
          <span>
            <Store size={19} /> Your personal tourist storefront
          </span>
          <Link
            prefetch={false}
            href={getGuideSharingPath(guide)}
            className="gd-primary"
          >
            Open my store
            <ArrowUpRight size={16} />
          </Link>
          <Link prefetch={false} href="/guide/qr" className="gd-text-link">
            My QR & promo code →
          </Link>
        </div>
      ) : (
        <PartnerBadge status={guide.status} />
      )}
      <ShopProfileEditor key={guide.id} guide={guide} />
      {!unlocked && (
        <div className="gd-profile-permission">
          <p>
            {guide.profileEditStatus === "requested"
              ? "Your request is waiting for Admin approval."
              : "Only Admin can unlock profile editing."}
          </p>
          <button
            type="button"
            className="gd-primary"
            disabled={busy || guide.profileEditStatus === "requested"}
            onClick={() => {
              void requestAccess();
            }}
          >
            {guide.profileEditStatus === "requested"
              ? "Awaiting Admin approval"
              : "Request edit permission"}
          </button>
        </div>
      )}
      {error && !unlocked && (
        <p className="pk-error" role="alert">
          {error}
        </p>
      )}
      {message && <Feedback>{message}</Feedback>}
      <PartnerPanel
        title="Profile & preferences"
        description="Your account details and payout preferences"
        actions={<PartnerBadge status={guide.status} />}
      >
        <form
          className="pk-form pk-form-padded"
          key={`${version}-${guide.id}-${guide.profileEditGrant ?? guide.profileUpdatedAt ?? "locked"}`}
          onSubmit={submit}
          autoComplete="off"
        >
          {error && (
            <p className="pk-error" role="alert">
              {error}
            </p>
          )}
          <fieldset className="gd-profile-fields" disabled={!unlocked || busy}>
            <div className="pk-form-grid">
              <PartnerField label="Full Name">
                <input
                  name="name"
                  required
                  minLength={3}
                  maxLength={100}
                  defaultValue={guide.name.replace(" · Demo", "")}
                />
              </PartnerField>
              <PartnerField label="Email">
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={guide.email}
                />
              </PartnerField>
              <PartnerField label="City">
                <input
                  name="city"
                  required
                  maxLength={100}
                  defaultValue={guide.city}
                />
              </PartnerField>
              <PartnerField label="WhatsApp Number">
                <input
                  name="phone"
                  type="tel"
                  required
                  defaultValue={guide.phone ?? "+212 600 000 000"}
                  maxLength={22}
                />
              </PartnerField>
              <PartnerField
                label="Area Guide"
                hint="Where you guide visitors, for example Agafay or Ourika."
              >
                <input
                  name="area"
                  required
                  maxLength={100}
                  defaultValue={guide.area || guide.city}
                />
              </PartnerField>
              <PartnerField label="Preferred Language">
                <select name="language" defaultValue={guide.language}>
                  <option value="EN">English</option>
                  <option value="FR">French</option>
                  <option value="ES">Spanish</option>
                </select>
              </PartnerField>
              <PartnerField label="Partner Status">
                <input value={guide.status} readOnly />
              </PartnerField>
              <PartnerField label="Guide ID">
                <input value={guide.id} readOnly />
              </PartnerField>
              <PartnerField
                label="Referral Code"
                hint="Your assigned referral code."
              >
                <input value={guide.code} readOnly />
              </PartnerField>
              <PartnerField label="Promo Code" hint="Your assigned promo code.">
                <input value={guide.code} readOnly />
              </PartnerField>
            </div>
            <div className="pk-profile-divider">
              <h3>Payout preferences</h3>
              <p>Your bank account holder name must match your full name.</p>
            </div>
            <div className="pk-form-grid">
              <PartnerField label="Payout Method">
                <select
                  value={method}
                  onChange={(e) =>
                    setMethod(e.target.value as GuidePayoutMethod)
                  }
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="mobile_wallet">Mobile Wallet</option>
                </select>
              </PartnerField>
            </div>
            <PayoutDetails method={method} guide={guide} />
            <div className="pk-form-actions">
              <button
                type="button"
                className="pk-button pk-secondary"
                onClick={() => {
                  setVersion((v) => v + 1);
                  setMethod(
                    (guide.payoutMethod as GuidePayoutMethod) ??
                      "bank_transfer",
                  );
                  setError("");
                  setMessage(
                    "Unsaved changes canceled. Your last saved details are restored.",
                  );
                }}
              >
                Cancel
              </button>
              <button type="submit" className="pk-button pk-primary">
                Save Changes
              </button>
            </div>
          </fieldset>
        </form>
      </PartnerPanel>
      <GuideProfilePreview />
    </section>
  );
}
