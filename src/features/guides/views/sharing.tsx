"use client";
import { getGuideSharingPath } from "../store-links";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Copy, Download, ArrowUpRight, QrCode } from "lucide-react";
import { defaultCard, usePlatform } from "@/features/platform/store";
import { GuideCard } from "@/features/platform/guide-card";
import { useReferralQr } from "../components/qr-tools";

export function GuideSharing() {
  const state = usePlatform();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const { qr, error } = useReferralQr(guide.code, getGuideSharingPath(guide));
  const design = state.cards[guide.id] ?? defaultCard;
  const [message, setMessage] = useState("");
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied to clipboard.");
    } catch {
      setMessage("Copy is unavailable. Select and copy the displayed value.");
    }
  }
  if (guide.status !== "approved")
    return (
      <section className="gd-subpage">
        <h1>Your QR & partner card</h1>
        <div className="gd-empty">
          <QrCode size={30} />
          <strong>Your application is {guide.status}</strong>
          <p>Your QR code and partner card become available after approval.</p>
        </div>
      </section>
    );
  return (
    <section className="gd-subpage gd-sharing">
      <p className="gd-kicker">READY FOR YOUR NEXT TOUR</p>
      <h1>Your QR & partner card</h1>
      <p>One scan opens your store. Keep your code and card ready to share.</p>
      <div className="gd-sharing-grid">
        <section className="gd-sharing-panel">
          <h2>Your guide QR code</h2>
          {qr ? (
            <Image
              className="gd-qr-image"
              src={qr.image}
              width={256}
              height={256}
              alt={`Store QR code for ${guide.name}`}
              unoptimized
            />
          ) : (
            <p role="status">{error || "Preparing your QR code…"}</p>
          )}
          <div className="gd-share-field">
            <span>Store link</span>
            <div>
              <input
                aria-label="Guide store link"
                readOnly
                value={qr?.url ?? ""}
              />
              <button
                aria-label="Copy store link"
                disabled={!qr}
                onClick={() => qr && copy(qr.url)}
              >
                <Copy size={18} />
              </button>
            </div>
          </div>
          <div className="gd-share-field">
            <span>Promo code</span>
            <div>
              <input
                aria-label="Guide promo code"
                readOnly
                value={guide.code}
              />
              <button
                aria-label="Copy promo code"
                onClick={() => copy(guide.code)}
              >
                <Copy size={18} />
              </button>
            </div>
            <small>
              Use on Etsy only when the matching coupon is active and
              applicable.
            </small>
          </div>
          <button
            className="gd-primary"
            disabled={!qr}
            onClick={() => {
              if (qr) {
                const anchor = document.createElement("a");
                anchor.href = qr.image;
                anchor.download = `ixitri-${guide.code}-qr.png`;
                anchor.click();
                setMessage("QR code downloaded as PNG.");
              }
            }}
          >
            <Download size={17} />
            Download QR as PNG
          </button>
          <Link
            prefetch={false}
            className="gd-text-link"
            href={getGuideSharingPath(guide)}
          >
            Open my store <ArrowUpRight size={17} />
          </Link>
          {message && <p role="status">{message}</p>}
        </section>
        <section className="gd-sharing-panel">
          {design.enabled ? (
            <GuideCard key={guide.id} guide={guide} design={design} />
          ) : (
            <div className="gd-empty">
              <strong>Your partner card is not published yet</strong>
              <p>IXITRI will make your card available here.</p>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
