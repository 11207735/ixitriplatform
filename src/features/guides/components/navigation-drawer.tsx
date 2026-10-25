"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useSharedGuideMode } from "@/features/platform/guide-context";
import {
  ArrowUpRight,
  ChevronRight,
  LogOut,
  Store,
  ArrowLeft,
  Pencil,
  UserRound,
  MessageCircle,
} from "lucide-react";
import { whatsappBusinessUrl } from "@/config/ixitri-shop";
import { usePlatform } from "@/features/platform/store";
import { getSharedShopSettings } from "@/features/platform/shop-catalog";
import { guideNavigation } from "../navigation";
import { getGuideSharingPath } from "../store-links";

export function GuideNavigationDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const state = usePlatform();
  const shared = useSharedGuideMode();
  const router = useRouter();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const pathname = usePathname();
  const profileImage =
    guide.profileImage || getSharedShopSettings(state)?.design?.profileImage;
  const dialog = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visible, setVisible] = useState(false);
  const descriptionId = useId();
  const storePath =
    guide.status === "approved" ? getGuideSharingPath(guide) : null;

  useEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    // Paint the off-screen position before starting the entrance transition.
    const frame = requestAnimationFrame(() => {
      element.getBoundingClientRect();
      setVisible(true);
    });
    return () => {
      cancelAnimationFrame(frame);
      if (closeTimer.current) clearTimeout(closeTimer.current);
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function close() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setVisible(false);
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? 0
      : 320;
    closeTimer.current = setTimeout(onClose, duration);
  }

  return (
    <dialog
      ref={dialog}
      id="guide-navigation-drawer"
      className="gd-navigation-drawer"
      data-visible={visible}
      aria-label="Partner navigation"
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const items = event.currentTarget.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        );
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="gd-navigation-content">
        <header className="gd-navigation-header">
          <button
            type="button"
            className="gd-menu-button"
            onClick={close}
            aria-label="Close partner navigation"
            autoFocus
          >
            <ArrowLeft size={25} strokeWidth={1.7} />
          </button>
          <h2>Profile</h2>
        </header>
        <section className="gd-menu-profile" aria-label="Guide profile details">
          <div className="gd-menu-avatar" aria-hidden="true">
            {profileImage ? (
              <Image
                src={profileImage}
                alt=""
                width={92}
                height={92}
                unoptimized
              />
            ) : (
              <UserRound size={46} strokeWidth={1.3} />
            )}
          </div>
          <h3>{guide.name.replace(/\s*· Demo$/, "")}</h3>
          <p className="gd-menu-profile-meta">
            IXITRI Partner | {guide.area || guide.city} Guide
          </p>
          <div className="gd-menu-profile-actions">
            <Link
              className="gd-edit-profile"
              aria-current={pathname === "/guide/profile" ? "page" : undefined}
              href="/guide/profile"
              onClick={close}
            >
              <Pencil size={16} strokeWidth={1.7} /> Edit Profile
            </Link>
            <a
              className="gd-edit-profile"
              href={`${whatsappBusinessUrl}?text=${encodeURIComponent(`Hi IXITRI Support, I am ${guide.name.replace(/\s*· Demo$/, "")}. I need help with my guide account (${guide.id}).`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} strokeWidth={1.7} /> Contact Support
            </a>
          </div>
        </section>
        <nav className="gd-menu" aria-label="Guide navigation">
          {guideNavigation.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-describedby={`${descriptionId}-${index}`}
              aria-current={item.href === pathname ? "page" : undefined}
              onClick={close}
            >
              <span className="gd-navigation-icon">
                <item.icon size={23} strokeWidth={1.6} />
              </span>
              <span>
                <strong>{item.label}</strong>
                <small id={`${descriptionId}-${index}`}>
                  {item.description}
                </small>
              </span>
              <ChevronRight size={18} strokeWidth={1.5} />
            </Link>
          ))}
          {storePath ? (
            <Link
              href={storePath}
              onClick={close}
              aria-label="Open my store"
              aria-describedby={`${descriptionId}-store`}
            >
              <span className="gd-navigation-icon">
                <Store size={23} strokeWidth={1.6} />
              </span>
              <span>
                <strong>Open my store</strong>
                <small id={`${descriptionId}-store`}>
                  Visit public Etsy / IXITRI shop
                </small>
              </span>
              <ArrowUpRight size={18} strokeWidth={1.5} />
            </Link>
          ) : (
            <span className="gd-navigation-unavailable" aria-disabled="true">
              <span className="gd-navigation-icon">
                <Store size={23} strokeWidth={1.6} />
              </span>
              <span>
                <strong>Open my store</strong>
                <small>Available after partner approval</small>
              </span>
            </span>
          )}
          <Link
            href="/guide/login"
            onClick={async (event) => {
              if (!shared) {
                close();
                return;
              }
              event.preventDefault();
              const response = await fetch("/api/guide/session", {
                method: "DELETE",
              });
              if (response.ok) {
                close();
                router.push("/guide/login");
                router.refresh();
              }
            }}
            aria-label="Logout"
          >
            <span className="gd-navigation-icon">
              <LogOut size={23} strokeWidth={1.6} />
            </span>
            <span>
              <strong>Logout</strong>
            </span>
            <ChevronRight size={18} strokeWidth={1.5} />
          </Link>
        </nav>
        <p className="gd-navigation-footer">
          IXITRI Partners · {guide.name.replace(/\s*· Demo$/, "")}
        </p>
      </div>
    </dialog>
  );
}
