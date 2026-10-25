/** Canonical public identifier; allocation and uniqueness are future server responsibilities. */
export function normalizeGuideCode(input: string): string | null {
  const code = input.trim().toUpperCase();
  return /^GUIDE_[A-Z0-9]{3,24}$/.test(code) ? code : null;
}
