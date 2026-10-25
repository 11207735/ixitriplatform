export function getGuideFirstName(name: string) {
  return (
    name
      .replace(/\s*· Demo$/, "")
      .trim()
      .split(/\s+/)[0] || "Guide"
  );
}

export function getGuideShopName(guide: { name: string; shopName?: string }) {
  return guide.shopName?.trim() || getGuideFirstName(guide.name);
}
