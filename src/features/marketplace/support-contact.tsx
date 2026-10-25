"use client";
import { usePlatform } from "@/features/platform/store";
export function SupportContact() {
  const { settings } = usePlatform();
  return settings.supportEmail ? (
    <p>
      Email{" "}
      <a className="pw-inline-link" href={`mailto:${settings.supportEmail}`}>
        {settings.supportEmail}
      </a>{" "}
      for collection questions.
    </p>
  ) : (
    <p>
      A public support email has not been configured yet. For a live Etsy order,
      contact the seller through your Etsy account.
    </p>
  );
}
