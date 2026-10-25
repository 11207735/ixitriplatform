"use client";
import { useState } from "react";
import { Eye, KeyRound } from "lucide-react";
import { useAdminDemo } from "../demo-context";
import type { AdminGuide } from "../types";
import { DataTable } from "../components/data-table";
import {
  CopyControl,
  DetailGrid,
  Field,
  Modal,
  Panel,
  SearchToolbar,
  SectionIntro,
  StatusBadge,
} from "../components/primitives";

function AccountDetails({
  guide,
  onClose,
}: {
  guide: AdminGuide;
  onClose: () => void;
}) {
  const { shared } = useAdminDemo();
  const [resetUrl, setResetUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function createResetLink() {
    if (busy) return;
    setBusy(true);
    setError("");
    setResetUrl("");
    try {
      const response = await fetch(
        `/api/admin/guides/${encodeURIComponent(guide.id)}/password-reset`,
        { method: "POST" },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error || "Unable to create a password reset link.",
        );
      setResetUrl(new URL(result.path, window.location.origin).href);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to create a password reset link.",
      );
    } finally {
      setBusy(false);
    }
  }
  const phone = guide.phone?.replace(/\D/g, "").replace(/^00/, "");
  return (
    <Modal title={`${guide.name} · Account details`} onClose={onClose} wide>
      <div className="ad-form-padded">
        <StatusBadge status={guide.status} />
        <DetailGrid
          items={[
            ["Guide ID", guide.id],
            ["Full name", guide.name],
            ["Account email", guide.email],
            ["WhatsApp / Phone", guide.phone || "Not provided"],
            ["City", guide.city || "Not provided"],
            ["Area Guide", guide.area || "Not provided"],
            ["Preferred language", guide.language],
            [
              "Payout method",
              guide.payoutMethod === "bank_transfer"
                ? "Bank Transfer"
                : guide.payoutMethod === "mobile_wallet"
                  ? "Mobile Wallet"
                  : guide.payoutMethod || "Not provided",
            ],
            ["Bank account holder", guide.bankAccountName || "Not provided"],
            ["RIB", guide.rib || "Not provided"],
            ["Referral / promo code", guide.code],
            ["Account created", guide.createdAt],
            ["Account verified", guide.verifiedAt || "Not yet verified"],
            ["Approved", guide.approvedAt || "Not recorded"],
            ["Profile last updated", guide.profileUpdatedAt || "Not recorded"],
            [
              "Password",
              shared
                ? "Private · stored as a secure hash"
                : "Not stored in this local preview",
            ],
          ]}
        />
        <CopyControl value={guide.email} label="Copy account email" />
        <h3>Password recovery</h3>
        <p>
          Confirm the guide’s identity and account email before sharing a
          private reset link. The guide chooses their own new password.
        </p>
        {shared ? (
          <>
            <button
              type="button"
              className="ad-button ad-primary"
              disabled={busy || guide.status !== "approved"}
              onClick={createResetLink}
            >
              <KeyRound size={16} />{" "}
              {busy ? "Creating link…" : "Create password reset link"}
            </button>
            {guide.status !== "approved" && (
              <p className="ad-muted">
                Password recovery is available for approved accounts. Review
                this guide’s account status first.
              </p>
            )}
          </>
        ) : (
          <p className="ad-notice">
            Password reset links are available in the shared admin workspace.
          </p>
        )}
        {error && (
          <p className="ad-form-error" role="alert">
            {error}
          </p>
        )}
        {resetUrl && (
          <div className="ad-form">
            <p role="status">
              Reset link ready. It expires in 15 minutes and can be used once.
              Creating another link replaces this one.
            </p>
            <Field label="Private password reset link">
              <input
                value={resetUrl}
                readOnly
                onFocus={(event) => event.target.select()}
              />
            </Field>
            <div className="ad-inline-actions">
              <CopyControl value={resetUrl} label="Copy password reset link" />
              {phone && (
                <a
                  className="ad-button"
                  href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hi ${guide.name}, here is your private IXITRI password reset link for ${guide.email}: ${resetUrl}\nIt expires in 15 minutes and can be used once.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Share reset link on WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function GuideAccountsView() {
  const { guides, shared } = useAdminDemo();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = guides.find((guide) => guide.id === selectedId);
  const search = query.trim().toLowerCase();
  const rows = guides
    .filter(
      (guide) =>
        `${guide.name} ${guide.email}`.toLowerCase().includes(search) &&
        (status === "all" || guide.status === status),
    )
    .toSorted((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <SectionIntro
        title="Guide Accounts"
        description="Search by name or account email to review registration details and help a guide recover access."
      />
      <Panel
        title="Guide account directory"
        subtitle={`${rows.length} matching accounts`}
      >
        <SearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Search guide name or email"
        >
          <select
            aria-label="Filter account status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">All statuses</option>
            {["pending", "approved", "rejected", "suspended"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </SearchToolbar>
        <DataTable
          key={`${search}:${status}`}
          label="Guide accounts"
          rows={rows}
          preview={!shared}
          columns={[
            {
              key: "name",
              label: "Guide",
              render: (guide) => <strong>{guide.name}</strong>,
            },
            {
              key: "email",
              label: "Account email",
              render: (guide) => guide.email,
            },
            {
              key: "phone",
              label: "WhatsApp / Phone",
              render: (guide) => guide.phone || "Not provided",
            },
            {
              key: "status",
              label: "Status",
              render: (guide) => <StatusBadge status={guide.status} />,
            },
            {
              key: "actions",
              label: "Account details",
              render: (guide) => (
                <button
                  className="ad-button"
                  aria-label={`View account for ${guide.name}`}
                  onClick={() => setSelectedId(guide.id)}
                >
                  <Eye size={16} /> View details
                </button>
              ),
            },
          ]}
        />
      </Panel>
      {selected && (
        <AccountDetails
          key={selected.id}
          guide={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  );
}
