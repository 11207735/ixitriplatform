"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MessageCircle, ArrowUpRight } from "lucide-react";
import {
  usePlatform,
  verifyGuideApplication,
  openGuideAccount,
} from "@/features/platform/store";
import { whatsappBusinessUrl } from "@/config/ixitri-shop";
import type { AdminGuide } from "@/features/admin/types";
import {
  verificationStopped,
  verificationStoppedMessage,
} from "@/features/platform/applications";
import { PartnerField } from "@/features/partners/components/primitives";

export function GuideVerificationStep({
  guideId,
  shared = false,
}: {
  guideId: string;
  shared?: boolean;
}) {
  const state = usePlatform();
  const [remoteGuide, setRemoteGuide] = useState<Pick<
    AdminGuide,
    "id" | "name" | "status" | "verificationAttempts"
  > | null>(null);
  const guide = shared
    ? remoteGuide
    : state.guides.find((item) => item.id === guideId);
  useEffect(() => {
    if (!shared) return;
    let cancelled = false;
    async function refresh() {
      try {
        const response = await fetch("/api/guide/application", {
          cache: "no-store",
        });
        const result = await response.json();
        if (!cancelled && response.ok) setRemoteGuide(result.guide);
      } catch {
        /* Keep the last known application until the connection resumes. */
      }
    }
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [shared]);
  const [error, setError] = useState("");
  const router = useRouter();
  if (!guide) return null;
  async function activate(code: string) {
    setError("");
    try {
      if (shared) {
        const response = await fetch("/api/guide/application", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        const result = await response.json();
        if (result.guide) setRemoteGuide(result.guide);
        if (!response.ok)
          throw new Error(result.error || "Unable to verify this code.");
        if (result.needsPassword) {
          router.push("/guide/login");
          router.refresh();
          return;
        }
      } else if (guide?.status === "approved")
        openGuideAccount(
          state.guides.find((item) => item.id === guideId)!.email,
        );
      else verifyGuideApplication(guideId, code);
      router.push("/guide");
      router.refresh();
    } catch (failure) {
      const message =
        failure instanceof Error
          ? failure.message
          : "Unable to verify this code.";
      setError(
        message === verificationStoppedMessage(guide?.name ?? "")
          ? ""
          : message,
      );
    }
  }
  return (
    <section className="gd-verification-step" aria-label="Guide verification">
      <p className="gd-kicker">STEP 2 · WHATSAPP VERIFICATION</p>
      <h3>
        {guide.status === "approved"
          ? "Your guide account is active"
          : "Verify your guide account"}
      </h3>
      {guide.status === "approved" && shared ? (
        <>
          <p>
            You already have an active account. Sign in with your email and
            password to continue.
          </p>
          <Link className="gd-primary" href="/guide/login">
            Sign in <ArrowUpRight size={16} />
          </Link>
        </>
      ) : guide.status === "approved" ? (
        <>
          <p>
            IXITRI has approved your application. You can now open your guide
            account.
          </p>
          <button
            className="gd-primary"
            type="button"
            onClick={() => {
              void activate("");
            }}
          >
            Open guide account <ArrowUpRight size={16} />
          </button>
        </>
      ) : guide.status === "pending" && verificationStopped(guide) ? (
        <>
          <p role="alert">{verificationStoppedMessage(guide.name)}</p>
          <a
            className="gd-primary"
            href={`${whatsappBusinessUrl}?text=${encodeURIComponent(`Hi IXITRI Support, I am ${guide.name}. My account verification has stopped after three incorrect codes. Please help me try again. Application: ${guide.id}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} /> Call Support
          </a>
        </>
      ) : guide.status === "pending" ? (
        <>
          <p>
            Your application is Pending Approval. Request your code from IXITRI
            on WhatsApp, then enter the six digits below. Admin approval also
            activates your account.
          </p>
          <a
            className="gd-primary"
            href={`${whatsappBusinessUrl}?text=${encodeURIComponent(`Hi IXITRI Support, I am ${guide.name}. Please send my verification code. Application: ${guide.id}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} /> Get Verification Code
          </a>
          <form
            className="pk-form"
            onSubmit={(event) => {
              event.preventDefault();
              void activate(
                String(
                  new FormData(event.currentTarget).get("verificationCode") ??
                    "",
                ),
              );
            }}
          >
            <PartnerField label="Verification Code">
              <input
                name="verificationCode"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="6-digit code"
              />
            </PartnerField>
            {error && (
              <p className="pk-error" role="alert">
                {error}
              </p>
            )}
            <button className="gd-primary" type="submit">
              Verify & activate account <ArrowUpRight size={16} />
            </button>
          </form>
        </>
      ) : (
        <p>
          This application is {guide.status}. Contact IXITRI Support for help.
        </p>
      )}
    </section>
  );
}
