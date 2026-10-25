"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
export function CopyButton({
  value,
  label = "Copy code",
}: {
  value: string;
  label?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }
  return (
    <span className="copy-control">
      <button type="button" onClick={copy} className="button button-secondary">
        {status === "copied" ? <Check size={16} /> : <Copy size={16} />}{" "}
        {status === "copied" ? "Copied" : label}
      </button>
      <span aria-live="polite" className="small">
        {status === "failed"
          ? "Copy unavailable. Select the code to copy it manually."
          : ""}
      </span>
    </span>
  );
}
