"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
function Selector() {
  const query = useSearchParams();
  return <LanguageSelect language={query.get("lang") ?? "en"} />;
}
export function LanguageControl() {
  return (
    <Suspense fallback={<LanguageSelect language="en" />}>
      <Selector />
    </Suspense>
  );
}
function LanguageSelect({ language }: { language: string }) {
  return (
    <select
      className="mp-language"
      aria-label="Collection language"
      value={
        ["en", "fr", "es"].includes(language.toLowerCase())
          ? language.toLowerCase()
          : "en"
      }
      onChange={(e) => {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", e.target.value);
        url.hash = "";
        window.location.assign(url.toString());
      }}
    >
      <option value="en">EN</option>
      <option value="fr">FR</option>
      <option value="es">ES</option>
    </select>
  );
}
