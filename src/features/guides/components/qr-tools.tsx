"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { Copy, Download, Share2, Printer, ArrowUpRight } from "lucide-react";
import { partnerProfile } from "../fixtures";
import type { AdminGuide } from "@/features/admin/types";
import {
  PartnerPanel,
  PartnerBadge,
} from "@/features/partners/components/primitives";
export function useReferralQr(
  code = partnerProfile.referralCode,
  path = `/r/${encodeURIComponent(code)}`,
) {
  const [qr, setQr] = useState<{
    code: string;
    path: string;
    url: string;
    image: string;
  } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let canceled = false;
    const url = new URL(path, window.location.origin).href;
    QRCode.toDataURL(url, {
      width: 512,
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#143e32", light: "#ffffff" },
    })
      .then((image) => {
        if (!canceled) setQr({ code, path, url, image });
      })
      .catch(() => {
        if (!canceled)
          setError(
            "QR generation is unavailable. Use the displayed referral code and try reloading.",
          );
      });
    return () => {
      canceled = true;
    };
  }, [code, path]);
  return { qr: qr?.code === code && qr.path === path ? qr : null, error };
}
function downloadImage(data: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = data;
  anchor.download = filename;
  anchor.click();
}
async function printableCard(
  imageUrl: string,
  url: string,
  guide: { name: string; code: string },
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1700;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const image = new window.Image();
  image.src = imageUrl;
  await image.decode();
  ctx.fillStyle = "#f8f8f1";
  ctx.fillRect(0, 0, 1200, 1700);
  ctx.fillStyle = "#143e32";
  ctx.fillRect(0, 0, 1200, 360);
  ctx.textAlign = "center";
  ctx.fillStyle = "#bfe7d2";
  ctx.font = "28px Arial";
  ctx.fillText("IXITRI PARTNERS", 600, 105);
  ctx.fillStyle = "#ffffff";
  ctx.font = "56px Georgia";
  ctx.fillText("A little closer to Morocco.", 600, 210);
  ctx.font = "25px Arial";
  ctx.fillText("SAMPLE CARD · DEMO REFERRAL IDENTITY", 600, 282);
  ctx.drawImage(image, 260, 422, 680, 680);
  ctx.fillStyle = "#143e32";
  ctx.font = "35px Georgia";
  ctx.fillText(`Discover with ${guide.name}`, 600, 1170);
  ctx.font = "bold 42px monospace";
  ctx.fillText(guide.code, 600, 1245);
  ctx.font = "24px Arial";
  ctx.fillText(
    "Scan to explore digital memories & artisan finds on IXITRI.",
    600,
    1310,
  );
  ctx.fillText("Purchases take place exclusively on Etsy.", 600, 1350);
  ctx.fillText(
    "Enter this code at Etsy checkout only when applicable.",
    600,
    1420,
  );
  ctx.fillText("Coupon unverified. No discount is promised.", 600, 1460);
  ctx.font = "19px monospace";
  const chunks = url.match(/.{1,65}/g) ?? [];
  chunks
    .slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, 600, 1540 + i * 30));
  ctx.font = "18px Arial";
  ctx.fillText(
    "Local preview link — not a production guide assignment.",
    600,
    1660,
  );
  return canvas.toDataURL("image/png");
}
export function ReferralActions({
  url,
  compact = false,
  storeMode = false,
  code = partnerProfile.promoCode,
}: {
  url: string;
  compact?: boolean;
  storeMode?: boolean;
  code?: string;
}) {
  const [message, setMessage] = useState("");
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(`${label} copied.`);
    } catch {
      setMessage(
        "Clipboard unavailable. Select the displayed link or code to copy it manually.",
      );
    }
  }
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Discover Morocco with IXITRI · demo",
          text: `Sample guide code: ${code}. Coupon unverified.`,
          url,
        });
        setMessage("Sample referral link shared.");
      } else await copy(url, "Referral link");
    } catch (error) {
      setMessage(
        error instanceof Error && error.name === "AbortError"
          ? "Sharing canceled."
          : "Sharing unavailable. Copy the displayed referral link instead.",
      );
    }
  }
  return (
    <>
      <div className={`pk-qr-actions ${compact ? "pk-compact-actions" : ""}`}>
        <button
          className="pk-button pk-primary"
          onClick={() => copy(code, "Sample code")}
        >
          <Copy size={16} /> Copy Code
        </button>
        <button
          className="pk-button pk-secondary"
          onClick={() => copy(url, "Referral link")}
        >
          <Copy size={16} />{" "}
          {storeMode ? "Copy Store Link" : "Copy Referral Link"}
        </button>
        <button className="pk-button pk-secondary" onClick={share}>
          <Share2 size={16} />{" "}
          {storeMode ? "Share Store" : "Share Referral Link"}
        </button>
      </div>
      {message && (
        <p className="pk-action-feedback" role="status">
          {message}
        </p>
      )}
    </>
  );
}
export function QrTools({
  compact = false,
  storeMode = false,
  guide = {
    id: partnerProfile.id,
    name: partnerProfile.name,
    code: partnerProfile.referralCode,
  },
  storePath = `/r/${encodeURIComponent(guide.code)}`,
}: {
  compact?: boolean;
  storeMode?: boolean;
  guide?: Pick<AdminGuide, "id" | "name" | "code">;
  storePath?: string;
}) {
  const { qr, error } = useReferralQr(guide.code, storePath);
  const [message, setMessage] = useState("");
  return (
    <PartnerPanel
      title={
        storeMode
          ? "Your store link & QR card"
          : compact
            ? "Your connection, ready to share"
            : "My QR & matching Etsy promo code"
      }
      description="Real QR · sample identity · coupon unverified"
      actions={<PartnerBadge status="demo" />}
      className={compact ? "pk-qr-compact" : ""}
    >
      <div className="pk-qr-content">
        <div className="pk-qr-image">
          {qr ? (
            <Image
              src={qr.image}
              width={230}
              height={230}
              unoptimized
              alt={`Scannable demo IXITRI referral QR for ${guide.code}`}
            />
          ) : (
            <div className="pk-qr-loading" role="status">
              {error || "Generating sample QR…"}
            </div>
          )}
          <span>DEMO IDENTITY · {guide.name}</span>
        </div>
        <div className="pk-qr-details">
          <p className="pk-eyebrow">REFERRAL CODE = ETSY PROMO IDENTIFIER</p>
          <strong className="pk-code">{guide.code}</strong>
          <p>
            The code belongs to this sample guide. Production codes will be
            assigned once by the server after approval.
          </p>
          <PartnerBadge status="unverified" />
          {qr && (
            <>
              <p className="pk-referral-url">{qr.url}</p>
              <ReferralActions
                url={qr.url}
                compact={compact}
                storeMode={storeMode}
                code={guide.code}
              />
            </>
          )}
        </div>
      </div>
      <div className="pk-download-actions">
        <button
          className="pk-button pk-secondary"
          disabled={!qr}
          onClick={() => {
            if (qr) {
              downloadImage(qr.image, `ixitri-DEMO-${guide.code}-qr.png`);
              setMessage(
                "Sample QR downloaded. It contains the local IXITRI referral URL.",
              );
            }
          }}
        >
          <Download size={16} /> Download QR
        </button>
        <button
          className="pk-button pk-secondary"
          disabled={!qr}
          onClick={async () => {
            try {
              if (qr) {
                downloadImage(
                  await printableCard(qr.image, qr.url, guide),
                  `ixitri-DEMO-${guide.code}-printable-card.png`,
                );
                setMessage(
                  "Printable sample card downloaded. Coupon status and demo identity are included.",
                );
              }
            } catch {
              setMessage("Printable card generation failed. Please try again.");
            }
          }}
        >
          <Download size={16} /> Download Printable QR Card
        </button>
        {!compact && (
          <button
            className="pk-button pk-secondary"
            disabled={!qr}
            onClick={() => window.print()}
          >
            <Printer size={16} /> Print QR Card
          </button>
        )}
      </div>
      {message && (
        <p className="pk-action-feedback" role="status">
          {message}
        </p>
      )}
      <p className="pk-qr-footnote">
        Preview link uses this browser’s origin. A localhost QR opens only on
        the same computer; a public deployment URL is required before sharing
        with tourists.
      </p>
      {qr && !compact && (
        <>
          <Link href={storePath} className="pk-text-link">
            {storeMode ? "Open My Store" : "Open the tourist landing preview"}{" "}
            <ArrowUpRight size={15} />
          </Link>
          <div className="pk-print-output">
            <h2>IXITRI PARTNERS</h2>
            <p>Sample QR card · {guide.name}</p>
            <Image
              src={qr.image}
              alt="Sample referral QR for printing"
              width={300}
              height={300}
              unoptimized
            />
            <strong>{guide.code}</strong>
            <p>
              Scan to discover digital memories & artisan finds on IXITRI.
              Purchase on Etsy.
            </p>
            <p>
              Enter the code at Etsy checkout only if an applicable coupon is
              verified. Coupon currently unverified; no discount promised.
            </p>
            <small>{qr.url}</small>
          </div>
        </>
      )}
    </PartnerPanel>
  );
}
export function HeroQr() {
  const { qr } = useReferralQr();
  return (
    <div className="pk-hero-qr">
      <span className="pk-hero-qr-brand">IXITRI PARTNERS</span>
      <strong>
        Carry a little
        <br />
        Morocco with you.
      </strong>
      {qr ? (
        <Image
          src={qr.image}
          alt="Sample IXITRI referral QR"
          width={142}
          height={142}
          unoptimized
        />
      ) : (
        <div className="pk-hero-qr-placeholder" />
      )}
      <code>{partnerProfile.promoCode}</code>
      <small>Scannable sample · coupon unverified</small>
    </div>
  );
}
