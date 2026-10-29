"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import type { AdminGuide } from "@/features/admin/types";
import type { CardDesign } from "./store";
import { getGuideSharingPath } from "@/features/guides/store-links";

function makePdf(jpeg: string): Blob {
  const data = Uint8Array.from(atob(jpeg.split(",")[1]), (c) =>
    c.charCodeAt(0),
  );
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets = [0];
  let length = 0;
  const write = (value: string | Uint8Array) => {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    chunks.push(bytes);
    length += bytes.length;
  };
  write("%PDF-1.4\n");
  const object = (id: number, body: string) => {
    offsets[id] = length;
    write(`${id} 0 obj\n${body}\nendobj\n`);
  };
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    3,
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 242.65 153.07] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>",
  );
  offsets[4] = length;
  write(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width 1200 /Height 760 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n`,
  );
  write(data);
  write("\nendstream\nendobj\n");
  const content = "q\n242.65 0 0 153.07 0 0 cm\n/Im0 Do\nQ\n";
  object(
    5,
    `<< /Length ${encoder.encode(content).length} >>\nstream\n${content}endstream`,
  );
  const xref = length;
  write("xref\n0 6\n0000000000 65535 f \n");
  for (let i = 1; i <= 5; i++)
    write(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  write(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}
async function cardCanvas(guide: AdminGuide, design: CardDesign) {
  const { default: QRCode } = await import("qrcode");
  const url = new URL(getGuideSharingPath(guide), location.origin).href;
  const qr = await QRCode.toDataURL(url, {
    width: 420,
    margin: 4,
    errorCorrectionLevel: "M",
  });
  const load = async (src: string) => {
    const image = new window.Image();
    image.src = src;
    await image.decode();
    return image;
  };
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle = design.color;
  ctx.fillRect(0, 0, 1200, 760);
  const color = parseInt(design.color.slice(1), 16);
  const brightness =
    ((color >> 16) * 299 + ((color >> 8) & 255) * 587 + (color & 255) * 114) /
    1000;
  ctx.fillStyle = brightness > 150 ? "#143e32" : "#ffffff";
  ctx.font = "bold 44px Arial";
  ctx.fillText("IXITRI • PARTNER CARD", 45, 85);
  if (design.artwork)
    ctx.drawImage(await load(design.artwork), 45, 115, 650, 270);
  const y = design.artwork ? 430 : 240;
  ctx.font = "36px Arial";
  ctx.fillText(design.title, 45, y, 650);
  ctx.font = "26px Arial";
  ctx.fillText(design.subtitle, 45, y + 55, 650);
  ctx.font = "28px Arial";
  ctx.fillText(guide.name, 45, y + 120, 650);
  ctx.drawImage(await load(qr), 735, 145, 420, 420);
  ctx.font = "bold 24px monospace";
  ctx.fillText(guide.code, 45, 650);
  ctx.font = "22px Arial";
  ctx.fillText(
    "Guide partner card • Purchases on Etsy • Coupon unverified",
    45,
    700,
  );
  return canvas;
}
export function GuideCard({
  guide,
  design,
}: {
  guide: AdminGuide;
  design: CardDesign;
}) {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let canceled = false;
    cardCanvas(guide, design)
      .then((canvas) => {
        if (!canceled) {
          setPreview(canvas.toDataURL("image/jpeg", 0.98));
          setError("");
        }
      })
      .catch(() => {
        if (!canceled)
          setError(
            "Unable to create card. Please reload or remove the artwork.",
          );
      });
    return () => {
      canceled = true;
    };
  }, [guide, design]);
  return (
    <section className="ix-guide-card">
      <h3>Your printable QR card</h3>
      <p>Designed by Admin · 85.6 × 54 mm · print at actual size</p>
      {preview && (
        <Image
          src={preview}
          width={600}
          height={380}
          alt={`Printable QR card for ${guide.name}`}
          unoptimized
        />
      )}
      {error && <p role="alert">{error}</p>}
      <button
        className="pk-button pk-primary ad-button ad-primary"
        disabled={!preview || !!error}
        onClick={() => {
          const url = URL.createObjectURL(makePdf(preview));
          const link = document.createElement("a");
          link.href = url;
          link.download = `ixitri-${guide.code}-card.pdf`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }}
      >
        Download QR card as PDF
      </button>
    </section>
  );
}
