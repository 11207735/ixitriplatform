import Link from "next/link";
export function PartnerBrand() {
  return (
    <Link
      href="/partners"
      className="pk-brand"
      aria-label="IXITRI Partners home"
    >
      <span>
        IXITRI<small>PARTNERS</small>
      </span>
    </Link>
  );
}
