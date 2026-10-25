"use client";
import { usePlatform } from "./store";
import { ReferralLink as Link } from "@/features/marketplace/referral-link";
import { ArrowRight } from "lucide-react";
export function HomeIntro() {
  const { settings } = usePlatform();
  return (
    <div className="pw-hero-copy">
      <p className="pw-hero-eyebrow">ONE MOMENT. ENDLESS POSSIBILITIES.</p>
      <h1>
        {settings.headline === "Stories. Memories. Beautiful Designs." ? (
          <>
            Stories.
            <br />
            Memories.
            <br />
            Beautiful Designs.
          </>
        ) : (
          settings.headline
        )}
      </h1>
      <p>{settings.description}</p>
      <p className="pw-hero-italic">For the moments you create and keep.</p>
      <Link href="/products" className="pw-button">
        SHOP THE COLLECTION <ArrowRight size={18} />
      </Link>
      {settings.supportEmail && (
        <p>
          <a href={`mailto:${settings.supportEmail}`}>
            Contact {settings.name}
          </a>
        </p>
      )}
    </div>
  );
}

export function PlatformName() {
  const { settings } = usePlatform();
  return <>{settings.name}</>;
}
