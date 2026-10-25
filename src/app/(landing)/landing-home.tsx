"use client";

import { useRouter } from "next/navigation";
import { useRef, type MouseEvent } from "react";
import styles from "./page.module.css";

export function LandingHome() {
  const router = useRouter();
  const lastClickAt = useRef<number | null>(null);

  function openPartners(event: MouseEvent<HTMLButtonElement>) {
    const now = performance.now();
    if (
      event.detail === 0 ||
      (lastClickAt.current !== null && now - lastClickAt.current <= 400)
    ) {
      lastClickAt.current = null;
      router.push("/partners");
    } else {
      lastClickAt.current = now;
    }
  }

  return (
    <main id="main">
      <div className={styles.identity}>
        <h1>
          <button type="button" className={styles.logo} onClick={openPartners}>
            IXITRI
          </button>
        </h1>
        <p>The Immortal star</p>
      </div>
    </main>
  );
}
