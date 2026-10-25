"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  usePlatform,
  ensureApplicationCodes,
  reviewGuideApplication,
  resetGuideVerification,
} from "@/features/platform/store";
import { verificationStopped } from "@/features/platform/applications";
import {
  SectionIntro,
  Panel,
  DetailGrid,
  CopyControl,
  StatusBadge,
} from "../components/primitives";

export function GuideApplicationsView({
  compact = false,
}: {
  compact?: boolean;
}) {
  const state = usePlatform();
  const [filter, setFilter] = useState("pending");
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    ensureApplicationCodes();
  }, []);
  const applications = state.guides.filter(
    (guide) =>
      (guide.verificationCode || guide.phone || guide.status === "pending") &&
      (filter === "all" || guide.status === filter),
  );
  function review(id: string, status: "approved" | "rejected") {
    try {
      reviewGuideApplication(id, status);
      setFeedback(
        status === "approved"
          ? "Guide approved. Their account is now active."
          : "Application rejected.",
      );
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Unable to update the application.",
      );
    }
  }
  return (
    <section className="ad-applications">
      {!compact && (
        <SectionIntro
          title="Guide Applications"
          description="Review submitted details, share verification codes on WhatsApp and activate guide accounts."
        />
      )}
      <Panel
        title="Guide Applications"
        subtitle={`${applications.length} ${filter === "all" ? "submitted" : filter} applications`}
        actions={
          compact ? (
            <Link href="/admin/applications" className="ad-text-link">
              View all applications →
            </Link>
          ) : (
            <select
              aria-label="Filter applications"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="pending">Pending approval</option>
              <option value="all">All applications</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          )
        }
      >
        <div className="ad-application-list">
          {!applications.length && (
            <p className="ad-empty">No applications in this category.</p>
          )}
          {(compact ? applications.slice(0, 3) : applications).map((guide) => (
            <article
              key={guide.id}
              className="ad-application-card"
              data-guide-id={guide.id}
            >
              <header>
                <h3>{guide.name}</h3>
                <StatusBadge status={guide.status} />
              </header>
              <DetailGrid
                items={[
                  ["Email", guide.email],
                  ["WhatsApp / Phone", guide.phone ?? "Not provided"],
                  ["City", guide.city],
                  ["Area Guide", guide.area ?? "Not provided"],
                  ["Language", guide.language],
                  ["Payout preference", guide.payoutMethod ?? "Not provided"],
                  [
                    "Account holder name",
                    guide.bankAccountName ?? "Not provided",
                  ],
                  ["RIB", guide.rib ?? "Not provided"],
                  [
                    "Submitted",
                    new Date(guide.createdAt).toLocaleDateString("en"),
                  ],
                ]}
              />
              {guide.status === "pending" && (
                <>
                  <p role="status">
                    {verificationStopped(guide)
                      ? "Verification stopped after 3 incorrect codes. Reset to let the guide try again."
                      : `${guide.verificationAttempts ?? 0} of 3 verification attempts used`}
                  </p>
                  <div className="ad-verification-code">
                    <span>System-generated Verification Code</span>
                    <strong>{guide.verificationCode ?? "Preparing…"}</strong>
                    {guide.verificationCode && (
                      <CopyControl
                        value={guide.verificationCode}
                        label="Copy Verification Code"
                      />
                    )}
                  </div>
                  <div className="ad-inline-actions">
                    <button
                      type="button"
                      className="ad-button"
                      onClick={() => {
                        try {
                          resetGuideVerification(guide.id);
                          setFeedback(
                            "Verification reopened. Copy the new code and send it to the guide on WhatsApp.",
                          );
                        } catch (error) {
                          setFeedback((error as Error).message);
                        }
                      }}
                    >
                      Try again · new verification code
                    </button>
                    {guide.phone &&
                      guide.verificationCode &&
                      !verificationStopped(guide) && (
                        <a
                          className="ad-button"
                          href={`https://wa.me/${guide.phone.replace(/\D/g, "").replace(/^00/, "")}?text=${encodeURIComponent(`Hi ${guide.name}, your IXITRI verification code is ${guide.verificationCode}. Enter this code to verify your guide account.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Send code on WhatsApp
                        </a>
                      )}
                    <button
                      type="button"
                      className="ad-button ad-primary"
                      onClick={() => review(guide.id, "approved")}
                    >
                      Approve guide
                    </button>
                    <button
                      type="button"
                      className="ad-button ad-danger-outline"
                      onClick={() => review(guide.id, "rejected")}
                    >
                      Reject application
                    </button>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      </Panel>
      {feedback && (
        <p className="ad-notice" role="status">
          {feedback}
        </p>
      )}
    </section>
  );
}
