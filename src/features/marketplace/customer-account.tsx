import Link from "next/link";
import { ArrowRight, UserRound } from "lucide-react";
export function CustomerAccount({ mode }: { mode: "signin" | "signup" }) {
  return (
    <section className="cr-account">
      <UserRound size={28} strokeWidth={1.3} />
      <p className="mp-kicker">YOUR CREATIVE SPACE</p>
      <h1>
        {mode === "signin"
          ? "Sign in to IXITRI."
          : "Create your IXITRI account."}
      </h1>
      <p>
        Customer accounts are not available yet. You can explore our digital
        designs and, when live listings are connected, purchase on Etsy without
        an IXITRI account.
      </p>
      <p className="cr-account-notice">
        Sign-up and sign-in require a customer authentication service, which is
        not connected in this preview.
      </p>
      <Link href="/#discover" className="mp-button">
        Explore digital products <ArrowRight size={16} />
      </Link>
      <Link
        href={mode === "signin" ? "/register" : "/login"}
        className="mp-text-link"
      >
        {mode === "signin" ? "Sign up" : "Sign in"} <ArrowRight size={15} />
      </Link>
    </section>
  );
}
