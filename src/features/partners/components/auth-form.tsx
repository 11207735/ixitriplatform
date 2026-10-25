"use client";
import Link from "next/link";
import {
  addApplication,
  usePlatform,
  openGuideAccount,
} from "@/features/platform/store";
import { useRouter } from "next/navigation";
import { GuideVerificationStep } from "@/features/guides/components/verification-step";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Eye, EyeOff, ArrowUpRight, LockKeyhole } from "lucide-react";
import { DemoNotice, PartnerField, Feedback } from "./primitives";
import { validateBankDetails } from "@/features/platform/applications";
import type { AdminGuide } from "@/features/admin/types";
import type { GuidePayoutMethod } from "@/features/guides/types";
import { whatsappBusinessUrl } from "@/config/ixitri-shop";
function PasswordField({
  label,
  role,
  shared = false,
  newPassword = false,
}: {
  label: string;
  role: "password" | "confirm";
  shared?: boolean;
  newPassword?: boolean;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="pk-field">
      <label htmlFor={id}>{label}</label>
      <div className="pk-password">
        <input
          id={id}
          type={visible ? "text" : "password"}
          data-password-role={role}
          required
          minLength={10}
          maxLength={128}
          autoComplete={
            shared ? (newPassword ? "new-password" : "current-password") : "off"
          }
          aria-describedby={`${id}-hint`}
        />
        <button
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      <small id={`${id}-hint`}>
        {shared
          ? newPassword
            ? "Choose a password between 10 and 128 characters."
            : "Enter the password for your guide account."
          : "Use a made-up sample password, at least 10 characters. It is never retained."}
      </small>
    </div>
  );
}
export function PayoutDetails({
  method,
  guide,
}: {
  method: GuidePayoutMethod;
  guide?: AdminGuide;
}) {
  if (method !== "bank_transfer")
    return (
      <fieldset className="pk-payout-placeholder" disabled>
        <legend>Illustrative wallet details</legend>
        <div className="pk-form-grid">
          {[
            ["Provider Name", "Demo Mobile Wallet"],
            ["Wallet Account Holder", "Sample Guide"],
            ["Wallet Phone Number", "+212 ••• ••• DEMO"],
          ].map(([label, value]) => (
            <PartnerField label={label} key={label}>
              <input value={value} readOnly />
            </PartnerField>
          ))}
        </div>
      </fieldset>
    );
  return (
    <fieldset className="pk-payout-placeholder">
      <legend>Bank account information</legend>
      <div className="pk-form-grid">
        <PartnerField
          label="Account Holder Name"
          hint="Enter the name on your bank account. It must match your Full Name."
        >
          <input
            name="bankAccountName"
            required
            maxLength={100}
            defaultValue={guide?.bankAccountName ?? ""}
            autoComplete="off"
          />
        </PartnerField>
        <PartnerField label="RIB" hint="24 digits. Spaces are allowed.">
          <input
            name="rib"
            required
            inputMode="numeric"
            pattern="[0-9 ]{24,48}"
            maxLength={48}
            defaultValue={guide?.rib ?? ""}
            autoComplete="off"
          />
        </PartnerField>
      </div>
    </fieldset>
  );
}
export function AuthForm({
  register = false,
  shared = false,
}: {
  register?: boolean;
  shared?: boolean;
}) {
  const state = usePlatform();
  const router = useRouter();
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [setupEmail, setSetupEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetExpired, setResetExpired] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  useEffect(() => {
    if (!shared) return;
    let cancelled = false;
    void fetch(register ? "/api/guide/application" : "/api/guide/session", {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!cancelled) {
          setSessionEnded(
            new URLSearchParams(window.location.search).get("reason") ===
              "session",
          );
          setResetExpired(
            new URLSearchParams(window.location.search).get("reason") ===
              "reset",
          );
        }
        if (response.ok) {
          const result = await response.json();
          if (!cancelled) {
            if (register) setApplicationId(result.guide.id);
            else {
              setSetupEmail(result.reset?.email ?? result.setup?.email ?? "");
              setResettingPassword(Boolean(result.reset));
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shared, register]);
  const selected = state.guides.find(
    (guide) => guide.id === state.selectedGuide,
  );
  const pendingId =
    applicationId ??
    (!shared && register && selected?.status === "pending" && selected.phone
      ? selected.id
      : null);
  const [method, setMethod] = useState<GuidePayoutMethod>("bank_transfer");
  const [errors, setErrors] = useState<string[]>([]);
  const [complete, setComplete] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setComplete(false);
    const form = event.currentTarget;
    const password = form.querySelector<HTMLInputElement>(
      '[data-password-role="password"]',
    )!;
    const confirm = form.querySelector<HTMLInputElement>(
      '[data-password-role="confirm"]',
    );
    const data = new FormData(form);
    const validation: string[] = [];
    // Shared accounts submit passwords only to the auth API. The isolated preview discards them.
    const submittedPassword = password.value;
    if (password.value.length < 10)
      validation.push(
        shared
          ? "Use a password of at least 10 characters."
          : "Use a sample password of at least 10 characters.",
      );
    if ((register || setupEmail) && password.value !== confirm?.value)
      validation.push(
        shared
          ? "The passwords must match."
          : "The sample passwords must match.",
      );
    if (
      register &&
      !/^\+?[\d\s()-]{8,22}$/.test(String(data.get("phone") ?? ""))
    )
      validation.push(
        "Use a sample phone number with 8–22 digits, spaces or punctuation.",
      );
    if (register && String(data.get("name") ?? "").trim().length < 3)
      validation.push("Full name must contain at least 3 characters.");
    if (register && method === "bank_transfer") {
      try {
        validateBankDetails(
          String(data.get("name") ?? ""),
          String(data.get("bankAccountName") ?? ""),
          String(data.get("rib") ?? ""),
        );
      } catch (error) {
        validation.push((error as Error).message);
      }
    }
    password.value = "";
    if (confirm) confirm.value = "";
    setErrors(validation);
    if (validation.length) return;
    if (submitting) return;
    setSubmitting(true);
    try {
      if (register) {
        try {
          const input = {
            name: String(data.get("name")).trim(),
            email: String(data.get("email")).trim(),
            phone: String(data.get("phone")).trim(),
            city: String(data.get("city") ?? "").trim(),
            area: String(data.get("area") ?? "").trim(),
            language: String(data.get("language")) as "EN" | "FR" | "ES",
            payoutMethod: method,
            bankAccountName: String(data.get("bankAccountName") ?? ""),
            rib: String(data.get("rib") ?? ""),
          };
          if (shared) {
            const response = await fetch("/api/guide/application", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...input, password: submittedPassword }),
            });
            const result = await response.json();
            if (!response.ok)
              throw new Error(result.error || "Unable to submit application.");
            setApplicationId(result.guide.id);
          } else setApplicationId(addApplication(input));
        } catch (error) {
          setErrors([
            error instanceof Error
              ? error.message
              : "Unable to save application locally.",
          ]);
          return;
        }
      } else if (shared) {
        try {
          const response = await fetch("/api/guide/session", {
            method: setupEmail ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: String(data.get("email") ?? ""),
              password: submittedPassword,
            }),
          });
          const result = await response.json();
          if (!response.ok)
            throw new Error(result.error || "Unable to sign in.");
          router.push(result.pending ? "/guide/register" : "/guide");
          router.refresh();
        } catch (failure) {
          setErrors([
            failure instanceof Error ? failure.message : "Unable to sign in.",
          ]);
        }
        return;
      } else {
        const email = String(data.get("email") ?? "");
        const guide = state.guides.find(
          (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
        );
        if (guide?.status === "pending") {
          setApplicationId(guide.id);
          setErrors([
            "Your application is pending verification or admin approval.",
          ]);
          return;
        }
        try {
          openGuideAccount(email);
          router.push("/guide");
        } catch (failure) {
          setErrors([
            failure instanceof Error
              ? failure.message
              : "Unable to open this guide account.",
          ]);
          return;
        }
      }
      form.reset();
      setComplete(true);
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <section className="gd-subpage gd-auth-page">
      <p className="gd-kicker">
        {register
          ? "JOIN THE IXITRI GUIDE COMMUNITY"
          : "YOUR ACCOUNT, IN ONE PLACE"}
      </p>
      <h1>{register ? "Become a guide partner." : "Welcome back."}</h1>
      <p>
        {register
          ? "Share your local knowledge. Keep your partner tools and earnings in one place."
          : "Your guide dashboard, QR code and partner updates are waiting."}
      </p>
      <div className="pk-auth-card gd-auth-card">
        <nav className="pk-auth-tabs" aria-label="Account forms">
          <Link
            href="/guide/login"
            aria-current={!register ? "page" : undefined}
          >
            Sign In
          </Link>
          <Link
            href="/guide/register"
            aria-current={register ? "page" : undefined}
          >
            Create Account
          </Link>
        </nav>
        <h2>
          {register
            ? "Create your account"
            : resettingPassword
              ? "Reset your account password"
              : setupEmail
                ? "Set your account password"
                : "Sign in to your account"}
        </h2>
        <p className="pk-muted">
          {register
            ? shared
              ? "Enter your details. IXITRI will review your application and send your verification code on WhatsApp."
              : "Preview the application. Bring your curiosity; use sample details only."
            : shared
              ? resettingPassword
                ? "Choose a new password for your guide account. This private link can be used once and expires after 15 minutes."
                : setupEmail
                  ? "Your account already exists. Choose your password to finish setting up sign-in."
                  : "Enter your account email and password. We’ll ask you to sign in again every 24 hours."
              : "Open a verified or approved guide in this local preview. Use a made-up password; this preview does not authenticate passwords."}
        </p>
        {shared ? (
          <p className="pk-muted">
            {register
              ? "New applications are reviewed by IXITRI and verified on WhatsApp."
              : "Sign in whenever you need your guide dashboard. Your session lasts 24 hours."}
          </p>
        ) : (
          <DemoNotice>
            Registration saves a sample application in this browser for Admin
            review. Use sample details; passwords are never stored.
          </DemoNotice>
        )}
        {sessionEnded && !register && (
          <p role="status">
            Please enter your account password to continue. For your account
            security, sign in again every 24 hours.
          </p>
        )}
        {resetExpired && !register && (
          <p role="alert">
            This password reset link is invalid or expired. Use Forgot password?
            to ask IXITRI Support for a new link.
          </p>
        )}
        {register && (
          <p>
            Already have an account? <Link href="/guide/login">Sign in</Link>
          </p>
        )}
        {complete && (
          <Feedback>
            {register
              ? shared
                ? "Application submitted as Pending Approval. Admin can review your details and send your verification code on WhatsApp."
                : "Application saved locally as Pending Approval. Admin can review it in this browser. No real account was created."
              : "Sign-in preview validated. You are not signed in; no credentials were sent or stored."}{" "}
          </Feedback>
        )}
        {pendingId && (
          <GuideVerificationStep guideId={pendingId} shared={shared} />
        )}
        {!(register && pendingId) && (
          <form
            className="pk-form"
            method="post"
            autoComplete={shared ? "on" : "off"}
            onSubmit={submit}
          >
            {errors.length > 0 && (
              <div className="pk-error" role="alert">
                <ul>
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </div>
            )}
            {register && (
              <PartnerField label="Full Name">
                <input
                  name="name"
                  required
                  minLength={3}
                  maxLength={100}
                  placeholder="Sample Guide"
                  autoComplete="off"
                />
              </PartnerField>
            )}
            <PartnerField label="Email Address">
              <input
                name="email"
                type="email"
                required
                placeholder="guide@example.com"
                autoComplete={shared ? "username" : "off"}
                key={setupEmail}
                defaultValue={setupEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
                readOnly={Boolean(setupEmail)}
              />
            </PartnerField>
            <div className={register || setupEmail ? "pk-form-grid" : ""}>
              <PasswordField
                label="Password"
                role="password"
                shared={shared}
                newPassword={register || Boolean(setupEmail)}
              />
              {(register || setupEmail) && (
                <PasswordField
                  label="Confirm Password"
                  role="confirm"
                  shared={shared}
                  newPassword
                />
              )}
            </div>
            {register && (
              <>
                <div className="pk-form-grid">
                  <PartnerField label="WhatsApp / Phone Number">
                    <input
                      name="phone"
                      type="tel"
                      required
                      maxLength={22}
                      placeholder="+212 600 000 000"
                      autoComplete="off"
                    />
                  </PartnerField>
                  <PartnerField label="Preferred Language">
                    <select name="language" defaultValue="EN">
                      <option value="EN">English</option>
                      <option value="FR">French</option>
                      <option value="ES">Spanish</option>
                    </select>
                  </PartnerField>
                </div>
                <PartnerField label="City">
                  <input
                    name="city"
                    required
                    maxLength={100}
                    placeholder="Marrakech"
                  />
                </PartnerField>
                <PartnerField
                  label="Area Guide"
                  hint="Where do you guide visitors? For example, Agafay, Ourika or Asni."
                >
                  <input
                    name="area"
                    required
                    maxLength={100}
                    placeholder="Agafay or Ourika"
                  />
                </PartnerField>
                <h3 className="pk-form-section-title">Payout preferences</h3>
                <PartnerField label="Preferred Payout Method">
                  <select
                    value={method}
                    onChange={(e) =>
                      setMethod(e.target.value as GuidePayoutMethod)
                    }
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="mobile_wallet">Mobile Wallet</option>
                  </select>
                </PartnerField>
                <PayoutDetails method={method} />
              </>
            )}
            <button
              type="submit"
              className="pk-button pk-primary"
              disabled={submitting}
            >
              {submitting
                ? "Please wait…"
                : register
                  ? shared
                    ? "Submit application"
                    : "Preview registration"
                  : shared
                    ? resettingPassword
                      ? "Reset password & sign in"
                      : setupEmail
                        ? "Set password & sign in"
                        : "Sign in"
                    : "Preview sign in"}
              <ArrowUpRight size={17} />
            </button>
            {!register && (
              <div>
                <a
                  href={`${whatsappBusinessUrl}?text=${encodeURIComponent(`Hi IXITRI Support, I forgot my password! This is my email address: ${(setupEmail || loginEmail).trim()}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => {
                    const email = event.currentTarget
                      .closest("form")
                      ?.querySelector<HTMLInputElement>('[name="email"]');
                    if (!email?.reportValidity()) event.preventDefault();
                  }}
                >
                  Forgot password?
                </a>
                <p className="pk-muted">
                  Enter your email above. WhatsApp will open with your request
                  ready to send to IXITRI Support.
                </p>
              </div>
            )}
            <p className="pk-form-footnote">
              <LockKeyhole size={14} />{" "}
              {shared
                ? "Your password is protected with a secure hash."
                : "Passwords are never stored."}{" "}
              {register &&
                "Account holder name and RIB are saved with your application for Admin review."}
            </p>
          </form>
        )}
        {register && !pendingId && (
          <details className="pk-onboarding-details">
            <summary>What happens after real registration?</summary>
            <ol>
              <li>Secure submission creates a Pending Approval account.</li>
              <li>An administrator reviews and approves the guide.</li>
              <li>The server reserves a unique, immutable referral code.</li>
              <li>
                The matching promo identifier is associated with the guide.
              </li>
              <li>
                An administrator separately creates and confirms the Etsy
                coupon.
              </li>
              <li>
                Approved partners receive activated tools; discounts require
                verified applicability.
              </li>
            </ol>
            <p>
              The preview code is a sample, never a client-generated production
              assignment.
            </p>
          </details>
        )}
      </div>
    </section>
  );
}
