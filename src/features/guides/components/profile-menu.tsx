"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronDown, QrCode, LogIn } from "lucide-react";
import { usePlatform } from "@/features/platform/store";
import { MyStoreMenuItem } from "./my-store-menu-item";
export function GuideProfileMenu() {
  const state = usePlatform();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const ref = useRef<HTMLDetailsElement>(null);
  function close() {
    if (ref.current) ref.current.open = false;
  }
  useEffect(() => {
    function pointer(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) close();
    }
    function key(event: KeyboardEvent) {
      if (event.key === "Escape" && ref.current?.open) {
        close();
        ref.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", pointer);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", pointer);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <details className="pk-profile-menu" ref={ref}>
      <summary aria-label="Guide profile menu">
        <span className="pk-avatar">{guide.name[0]}</span>
        <span className="pk-profile-menu-name">
          <strong>{guide.name}</strong>
          <small>Guide partner</small>
        </span>
        <ChevronDown size={13} />
      </summary>
      <div className="pk-profile-dropdown">
        <p>
          {guide.name}
          <small>{guide.code}</small>
        </p>
        <MyStoreMenuItem onNavigate={close} />
        <Link prefetch={false} href="/guide/store" onClick={close}>
          <QrCode size={18} />
          Store & sharing
        </Link>
        <Link prefetch={false} href="/guide/login" onClick={close}>
          <LogIn size={18} />
          Login preview
        </Link>
      </div>
    </details>
  );
}
