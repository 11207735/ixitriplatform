import { notFound } from "next/navigation";
import { BotanicalDivider } from "@/features/marketplace/botanical";
import { SupportContact } from "@/features/marketplace/support-contact";
const pages = {
  contact: {
    title: "Contact",
    content: [
      "Questions about a design, a file, or your creative project? Use the configured support address below when available.",
    ],
  },
  faq: {
    title: "Frequently Asked Questions",
    content: [
      "Where do purchases happen? Live purchases are completed on Etsy. IXITRI has no internal checkout.",
      "Are clothing items shipped? The current clothing products are downloadable design files. Garments in previews are mockups and are not included.",
      "Can I edit templates in Canva? Check editing compatibility on the seller’s Etsy listing before purchasing.",
      "Why is View on Etsy disabled? A product needs an approved Etsy destination before purchasing is available.",
      "How do guide referrals work? Eligible guide codes are carried through product browsing and checked before outbound attribution.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    content: [
      "Preview notice: a production privacy policy has not yet been configured.",
      "IXITRI stores platform records and guide accounts on the server. Local workspace previews use browser storage. Newsletter submissions are not connected to a subscription service.",
      "Referral codes and language choices are carried in navigation URLs. Configured outbound links pass through IXITRI’s referral route before opening Etsy. Etsy purchases are governed by Etsy’s own privacy practices.",
    ],
  },
  terms: {
    title: "Terms of Service",
    content: [
      "Preview notice: production terms of service have not yet been configured.",
      "Product prices and information come from the saved catalog. Confirm inventory, file specifications, usage rights, and availability on the seller’s Etsy listing.",
      "Purchases occur on an approved Etsy listing. Confirm the seller’s license, delivery information, and terms before purchasing. IXITRI does not operate a cart or internal checkout.",
    ],
  },
};
function getPage(key: string) {
  return Object.hasOwn(pages, key)
    ? pages[key as keyof typeof pages]
    : undefined;
}
export function generateStaticParams() {
  return Object.keys(pages).map((information) => ({ information }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ information: string }>;
}) {
  return {
    title: getPage((await params).information)?.title ?? "Page not found",
  };
}
export default async function InformationPage({
  params,
}: {
  params: Promise<{ information: string }>;
}) {
  const { information } = await params;
  const page = getPage(information);
  if (!page) notFound();
  return (
    <article className="pw-information">
      <p className="pw-eyebrow">IXITRI · SUPPORT</p>
      <h1>{page.title}</h1>
      <BotanicalDivider />
      {page.content.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {information === "contact" && <SupportContact />}
    </article>
  );
}
