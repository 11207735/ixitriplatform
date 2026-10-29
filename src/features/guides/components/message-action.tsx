import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { GuideInboxItem } from "../inbox";
export function MessageAction({ update }: { update: GuideInboxItem }) {
  if (!update.link) return null;
  return update.link.startsWith("/") ? (
    <Link prefetch={false} href={update.link} className="gd-text-link">
      {update.linkLabel}
      <ArrowUpRight size={16} />
    </Link>
  ) : (
    <a
      href={update.link}
      className="gd-text-link"
      target="_blank"
      rel="noopener noreferrer"
    >
      {update.linkLabel}
      <ArrowUpRight size={16} />
    </a>
  );
}
