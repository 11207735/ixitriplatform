import type { AdminGuide } from "@/features/admin/types";

export const MAX_VERIFICATION_ATTEMPTS = 3;
export type ApplicationInput = Pick<
  AdminGuide,
  | "name"
  | "email"
  | "phone"
  | "city"
  | "area"
  | "language"
  | "payoutMethod"
  | "bankAccountName"
  | "rib"
>;

export function normalizeAccountName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}
export function validateBankDetails(
  name: string,
  accountName: string,
  rib: string,
) {
  if (
    typeof accountName !== "string" ||
    !accountName.trim() ||
    accountName.length > 100 ||
    normalizeAccountName(name) !== normalizeAccountName(accountName)
  )
    throw new Error("The bank account holder name must match your Full Name.");
  if (typeof rib !== "string" || !/^\d{24}$/.test(rib.replace(/\s/g, "")))
    throw new Error("Enter a valid RIB containing exactly 24 digits.");
}
export function validateApplication(input: ApplicationInput) {
  if (
    input.area !== undefined &&
    (typeof input.area !== "string" ||
      !input.area.trim() ||
      input.area.length > 100)
  )
    throw new Error(
      "Enter your guiding area, for example Agafay or Ourika (up to 100 characters).",
    );
  if (
    typeof input.name !== "string" ||
    input.name.trim().length < 3 ||
    input.name.length > 100 ||
    typeof input.email !== "string" ||
    input.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) ||
    typeof input.phone !== "string" ||
    !/^\+?[\d\s()-]{8,22}$/.test(input.phone) ||
    typeof input.city !== "string" ||
    !input.city.trim() ||
    input.city.length > 100 ||
    !["EN", "FR", "ES"].includes(input.language) ||
    !["bank_transfer", "mobile_wallet"].includes(input.payoutMethod ?? "")
  )
    throw new Error(
      "Enter a valid full name, email, phone number, city and payout method.",
    );
  if (input.payoutMethod === "bank_transfer")
    validateBankDetails(
      input.name,
      input.bankAccountName ?? "",
      input.rib ?? "",
    );
}
export function generateVerificationCode(existing: string[] = []) {
  let code: string;
  do {
    code = String(
      100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000),
    );
  } while (existing.includes(code));
  return code;
}
export function createApplication(
  input: ApplicationInput,
  guides: AdminGuide[],
): AdminGuide {
  validateApplication(input);
  if (typeof input.area !== "string" || !input.area.trim())
    throw new Error("Enter your guiding area, for example Agafay or Ourika.");
  if (guides.length >= 5000)
    throw new Error("Registration is full. Contact IXITRI Support.");
  if (
    guides.some(
      (guide) => guide.email.toLowerCase() === input.email.trim().toLowerCase(),
    )
  )
    throw new Error(
      "You already have an account or application with this email. Sign in to continue; do not create another account.",
    );
  const id = crypto.randomUUID();
  const zero = { amountMinor: 0, currency: "USD" };
  return {
    ...input,
    name: input.name.trim(),
    email: input.email.trim(),
    area: input.area.trim(),
    bankAccountName:
      input.payoutMethod === "bank_transfer"
        ? input.bankAccountName?.trim()
        : undefined,
    rib:
      input.payoutMethod === "bank_transfer"
        ? input.rib?.replace(/\s/g, "")
        : undefined,
    id,
    code: `GUIDE_${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`,
    status: "pending",
    verificationCode: generateVerificationCode(
      guides.map((guide) => guide.verificationCode ?? ""),
    ),
    verificationAttempts: 0,
    createdAt: new Date().toISOString(),
    visits: 0,
    clicks: 0,
    sales: 0,
    lifetime: zero,
    pending: zero,
    available: zero,
  };
}
export function verificationStopped(
  guide: Pick<AdminGuide, "verificationAttempts">,
) {
  return (guide.verificationAttempts ?? 0) >= MAX_VERIFICATION_ATTEMPTS;
}
export function verificationStoppedMessage(name: string) {
  return `Hi ${name}, your account verification has stopped. Call support.`;
}
