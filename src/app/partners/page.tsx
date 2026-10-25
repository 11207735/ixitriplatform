import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { whatsappBusinessUrl } from "@/config/ixitri-shop";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "IXITRI Partners",
  description: "Local knowledge. New possibilities. Become an IXITRI partner.",
};

const contactMessage = "Hello IXITRI Team, i need a Help/Quation about ...";

export default function PartnersPage() {
  return (
    <main className={styles.main}>
      <div
        className={styles.gallery}
        role="img"
        aria-label="Empty portrait spaces reserved for guides with top level scores"
      >
        {Array.from({ length: 9 }, (_, guide) => (
          <div className={styles.portrait} key={guide} aria-hidden="true">
            <span>?</span>
          </div>
        ))}
      </div>
      <section className={styles.content} aria-labelledby="partner-heading">
        <p className={styles.eyebrow}>IXITRI Partners</p>
        <h1 className={styles.heading} id="partner-heading">
          Local knowledge.
          <span>New possibilities.</span>
        </h1>
        <p className={styles.description}>
          Turn the places you know into new opportunities.
        </p>
        <div className={styles.actions}>
          <Link href="/guide/register" className={styles.primary}>
            Become a Partner <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/guide/login" className={styles.secondary}>
            Login
          </Link>
        </div>
        <a
          href={`${whatsappBusinessUrl}?text=${encodeURIComponent(contactMessage)}`}
          className={styles.contact}
          target="_blank"
          rel="noopener noreferrer"
        >
          Contact Us
        </a>
      </section>
    </main>
  );
}
