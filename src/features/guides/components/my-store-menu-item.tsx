"use client";
import { usePlatform } from "@/features/platform/store";
import Link from "next/link";
import { Store } from "lucide-react";
import { getGuideSharingPath } from "../store-links";
export function MyStoreMenuItem({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  const state = usePlatform();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const href = guide.status === "approved" ? getGuideSharingPath(guide) : null;
  return href ? (
    <Link
      prefetch={false}
      href={href}
      className={className}
      onClick={onNavigate}
    >
      <Store size={20} strokeWidth={1.6} /> My Store
    </Link>
  ) : (
    <span className="pk-store-inactive">Store: {guide.status}</span>
  );
}
