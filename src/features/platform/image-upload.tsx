"use client";
import { useState } from "react";
import Image from "next/image";
export function ImageUpload({
  value,
  onChange,
  label = "Upload image from device",
  hint = "PNG, JPEG or WebP. Saved locally in this browser.",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  hint?: string;
}) {
  const [error, setError] = useState("");
  return (
    <div className="ix-upload">
      <label>
        {label}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            try {
              if (
                !["image/png", "image/jpeg", "image/webp"].includes(
                  file.type,
                ) ||
                file.size > 10 * 1024 * 1024
              )
                throw new Error(
                  "Choose a PNG, JPEG or WebP image up to 10 MB.",
                );
              const bitmap = await createImageBitmap(file);
              const canvas = document.createElement("canvas");
              const scale = Math.min(
                1,
                1200 / Math.max(bitmap.width, bitmap.height),
              );
              canvas.width = Math.round(bitmap.width * scale);
              canvas.height = Math.round(bitmap.height * scale);
              const ctx = canvas.getContext("2d");
              if (!ctx) throw new Error("Image processing unavailable.");
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
              bitmap.close();
              onChange(canvas.toDataURL("image/jpeg", 0.8));
              setError("");
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "Unable to load image.",
              );
            }
            event.target.value = "";
          }}
        />
      </label>
      <small>{hint}</small>
      {value && (
        <Image
          src={value}
          alt="Selected image preview"
          width={220}
          height={160}
          unoptimized
          style={{ objectFit: "contain" }}
        />
      )}
      {value && (
        <button type="button" onClick={() => onChange("")}>
          Remove uploaded image
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
