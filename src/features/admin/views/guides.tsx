"use client";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { Eye, Pencil, QrCode } from "lucide-react";
import {
  guideOnline,
  usePlatform,
  updatePlatform,
} from "@/features/platform/store";
import { reviewProfileEditing } from "@/features/platform/profile-editing";
import { GuideCard } from "@/features/platform/guide-card";
import { useAdminDemo } from "../demo-context";
import type { AdminGuide, AdminLanguage, DemoGuideStatus } from "../types";
import { DataTable } from "../components/data-table";
import {
  BackendNotice,
  SectionIntro,
  Panel,
  SearchToolbar,
  StatusBadge,
  Modal,
  DetailGrid,
  Field,
  CopyControl,
} from "../components/primitives";
import { NumericValue } from "@/components/ui/numeric-value";
import { formatMoney } from "@/lib/format";
import { demoOrders } from "../fixtures";
import Link from "next/link";
function GuideDetailsPanel({
  guide,
  onClose,
  editInitially = false,
}: {
  guide: AdminGuide;
  onClose: () => void;
  editInitially?: boolean;
}) {
  const { saveGuide } = useAdminDemo();
  const platform = usePlatform();
  const [tab, setTab] = useState(editInitially ? "profile" : "activity");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<DemoGuideStatus>(guide.status);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim(),
      email = String(data.get("email") ?? "").trim(),
      reason = String(data.get("reason") ?? "").trim();
    if (name.length < 3 || reason.length < 8) {
      setError(
        "Enter a name and a correction/approval reason of at least 8 characters.",
      );
      return;
    }
    saveGuide(
      {
        ...guide,
        name,
        email,
        language: String(data.get("language")) as AdminLanguage,
        status,
      },
      reason,
    );
    onClose();
  }
  const url = `${typeof window === "undefined" ? "http://localhost:3000" : window.location.origin}/r/${guide.code}`;
  return (
    <Modal title={guide.name} onClose={onClose} wide>
      <div className="ad-tabs" role="group" aria-label="Guide detail sections">
        {["activity", "profile", "qr card", "history"].map((label) => (
          <button
            className={tab === label ? "active" : ""}
            key={label}
            onClick={() => setTab(label)}
            aria-pressed={tab === label}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "profile" ? (
        <form className="ad-form" onSubmit={submit}>
          <BackendNotice>
            Preview edits only. Codes are permanently assigned and cannot be
            edited here.
          </BackendNotice>
          {error && (
            <p className="ad-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="ad-form-grid">
            <Field label="Guide full name">
              <input
                name="name"
                required
                minLength={3}
                maxLength={100}
                defaultValue={guide.name}
              />
            </Field>
            <Field label="Email">
              <input
                name="email"
                type="email"
                required
                defaultValue={guide.email}
              />
            </Field>
            <Field label="Preferred language">
              <select name="language" defaultValue={guide.language}>
                {["EN", "FR", "ES"].map((lang) => (
                  <option key={lang}>{lang}</option>
                ))}
              </select>
            </Field>
            <Field label="Approval status (preview)">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DemoGuideStatus)}
              >
                {["pending", "approved", "rejected", "suspended"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="ad-inline-actions">
            {guide.status === "pending" && (
              <>
                <button
                  type="button"
                  className="ad-button"
                  onClick={() => setStatus("approved")}
                >
                  Preview approval
                </button>
                <button
                  type="button"
                  className="ad-button ad-danger-outline"
                  onClick={() => setStatus("rejected")}
                >
                  Preview rejection
                </button>
              </>
            )}
            {guide.status === "approved" ? (
              <button
                type="button"
                className="ad-button ad-danger-outline"
                onClick={() => setStatus("suspended")}
              >
                Preview suspension
              </button>
            ) : (
              guide.status === "suspended" && (
                <button
                  type="button"
                  className="ad-button"
                  onClick={() => setStatus("approved")}
                >
                  Preview reactivation
                </button>
              )
            )}
          </div>
          <Field label="Assigned referral / Etsy promo code">
            <input value={guide.code} readOnly />
          </Field>
          <Field label="Correction or approval reason">
            <textarea
              name="reason"
              required
              minLength={8}
              maxLength={1000}
              rows={3}
              placeholder="Explain this preview change…"
            />
          </Field>
          <div className="ad-dialog-actions">
            <button type="button" className="ad-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="ad-button ad-primary">
              Save demo guide
            </button>
          </div>
        </form>
      ) : tab === "qr card" ? (
        <div className="ad-form-padded">
          {platform.cards[guide.id]?.enabled ? (
            <GuideCard guide={guide} design={platform.cards[guide.id]} />
          ) : (
            <p>No published card for this guide yet.</p>
          )}
          <Link href="/admin/qr-cards" className="ad-button">
            Design & assign QR card <QrCode size={16} />
          </Link>
          <p className="ad-break ad-mono">{url}</p>
          <CopyControl value={url} label="Copy sample referral link" />
        </div>
      ) : tab === "history" ? (
        <>
          <BackendNotice>
            Illustrative attribution history. No real transactions or evidence
            are available.
          </BackendNotice>
          <DataTable
            label="Guide attribution history"
            rows={demoOrders.filter((order) => order.guideId === guide.id)}
            columns={[
              { key: "id", label: "Order", render: (o) => o.id },
              { key: "date", label: "Date", render: (o) => o.date },
              {
                key: "status",
                label: "Verification",
                render: (o) => <StatusBadge status={o.status} />,
              },
            ]}
          />
        </>
      ) : (
        <>
          <div className="ad-profile-summary">
            <span className="ad-avatar ad-avatar-large">
              {guide.name.slice(0, 1)}
            </span>
            <div>
              <h3>{guide.name}</h3>
              <p>
                {guide.city} · {guide.id}
              </p>
            </div>
            <StatusBadge status={guide.status} />
          </div>
          <DetailGrid
            items={[
              ["Email", guide.email],
              ["Phone", guide.phone ?? "Not provided"],
              ["City", guide.city || "Not provided"],
              ["Payout preference", guide.payoutMethod ?? "Not provided"],
              ["Account holder name", guide.bankAccountName ?? "Not provided"],
              ["RIB", guide.rib ?? "Not provided"],
              ["Created date", guide.createdAt],
              ["Preferred language", guide.language],
              ["Referral / Etsy promo code", guide.code],
              ["Total referral visits", guide.visits.toLocaleString("en")],
              ["Outbound Etsy clicks", guide.clicks.toLocaleString("en")],
              ["Total confirmed sales", guide.sales],
              ["Lifetime commission", formatMoney(guide.lifetime)],
              ["Pending balance", formatMoney(guide.pending)],
              ["Available balance", formatMoney(guide.available)],
            ]}
          />
          <BackendNotice>
            Wallet totals include confirmed commissions. Open Guide Wallets for
            weekly progress, unpaid earnings and monthly transfers.
          </BackendNotice>
          <button
            className="ad-button ad-primary"
            onClick={() => setTab("profile")}
          >
            <Pencil size={15} /> Edit demo profile
          </button>
        </>
      )}
    </Modal>
  );
}
function ProfileEditRequests() {
  const state = usePlatform();
  const [feedback, setFeedback] = useState("");
  const requests = state.guides.filter(
    (guide) =>
      guide.profileEditStatus === "requested" ||
      guide.profileEditStatus === "approved",
  );
  function review(id: string, approve: boolean) {
    try {
      updatePlatform((current) => reviewProfileEditing(current, id, approve));
      setFeedback(
        approve
          ? "Profile editing unlocked. The guide can now save their changes."
          : "Profile editing locked.",
      );
    } catch (error) {
      setFeedback((error as Error).message);
    }
  }
  return (
    <Panel
      title="Profile edit requests"
      subtitle="Approve one profile update, or keep editing locked."
    >
      <div className="ad-form-padded">
        {!requests.length && <p>No profile editing requests.</p>}
        {requests.map((guide) => (
          <article
            className="ix-message"
            key={guide.id}
            data-profile-request={guide.id}
          >
            <strong>{guide.name}</strong>
            <p>
              {guide.email} · {guide.city} ·{" "}
              {guide.phone ?? "No phone provided"}
            </p>
            <p>
              {guide.profileEditStatus === "approved"
                ? "Editing unlocked until the guide saves their profile."
                : "Waiting for permission to edit their profile."}
            </p>
            <div className="ad-inline-actions">
              {guide.profileEditStatus === "requested" && (
                <button
                  type="button"
                  className="ad-button ad-primary"
                  onClick={() => review(guide.id, true)}
                >
                  Approve profile edit
                </button>
              )}
              <button
                type="button"
                className="ad-button"
                onClick={() => review(guide.id, false)}
              >
                {guide.profileEditStatus === "approved"
                  ? "Lock profile"
                  : "Keep locked"}
              </button>
            </div>
          </article>
        ))}
        {feedback && (
          <p role="status" className="ad-notice">
            {feedback}
          </p>
        )}
      </div>
    </Panel>
  );
}
export function GuidesView({ performance = false }: { performance?: boolean }) {
  const { guides } = useAdminDemo();
  const platform = usePlatform();
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 15000);
    return () => clearInterval(timer);
  }, []);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<{
    guide: AdminGuide;
    edit: boolean;
  } | null>(null);
  const [sort, setSort] = useState("name");
  const reviewed = useRef<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("review");
    const guide = guides.find((g) => g.id === id);
    if (!guide || reviewed.current === id) return;
    const timer = setTimeout(() => {
      reviewed.current = id;
      setSelected({ guide, edit: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [guides]);
  const rows = guides
    .filter(
      (g) =>
        `${g.name} ${g.code} ${g.email}`
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (status === "all" || g.status === status),
    )
    .toSorted((a, b) =>
      sort === "visits" ? b.visits - a.visits : a.name.localeCompare(b.name),
    );
  return (
    <>
      <SectionIntro
        title={
          performance ? "Local connections, measured" : "Your guide partners"
        }
        description={
          performance
            ? "Lifetime illustrative activity by guide; visits and clicks do not establish a sale."
            : "Review onboarding, preferred languages and stable guide codes."
        }
      />
      <ProfileEditRequests />
      <BackendNotice>
        Online indicators reflect open Guide tabs in this browser only. Review
        application details before approving.
      </BackendNotice>
      <Panel>
        <SearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Search guides, email or code"
        >
          <select
            aria-label="Filter guide status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["all", "pending", "approved", "rejected", "suspended"].map(
              (s) => (
                <option key={s} value={s}>
                  {s === "all" ? "All statuses" : s}
                </option>
              ),
            )}
          </select>
          <select
            aria-label="Sort guides"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="name">Name A–Z</option>
            <option value="visits">Most visits</option>
          </select>
        </SearchToolbar>
        <DataTable
          label="Guide partners"
          rows={rows}
          columns={[
            {
              key: "guide",
              label: "Guide",
              render: (g) => (
                <div className="ad-person-cell">
                  <span className="ad-avatar">{g.name.slice(0, 1)}</span>
                  <span>
                    <strong>{g.name}</strong>
                    <small>
                      {g.city} · {g.language}
                    </small>
                  </span>
                </div>
              ),
            },
            {
              key: "presence",
              label: "Online status",
              render: (g) => (
                <span
                  className={
                    guideOnline(platform, g.id, now) ? "ix-online" : "ad-muted"
                  }
                >
                  {guideOnline(platform, g.id, now)
                    ? "Online in this browser"
                    : "Offline / no local activity"}
                </span>
              ),
            },
            {
              key: "code",
              label: "Referral / promo code",
              render: (g) => <span className="ad-mono">{g.code}</span>,
            },
            {
              key: "visits",
              label: "Visits / clicks",
              render: (g) => (
                <span>
                  {g.visits.toLocaleString("en")} /{" "}
                  {g.clicks.toLocaleString("en")}
                </span>
              ),
            },
            {
              key: "sales",
              label: "Confirmed sales",
              render: (g) => <NumericValue value={g.sales} />,
            },
            {
              key: "commission",
              label: "Lifetime earned",
              render: (g) => formatMoney(g.lifetime),
            },
            {
              key: "status",
              label: "Status",
              render: (g) => <StatusBadge status={g.status} />,
            },
            {
              key: "actions",
              label: "Actions",
              render: (g) => (
                <div className="ad-row-actions">
                  <button
                    className="ad-icon-button"
                    aria-label={`View ${g.name}`}
                    onClick={() => setSelected({ guide: g, edit: false })}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    className="ad-icon-button"
                    aria-label={`Edit ${g.name}`}
                    onClick={() => setSelected({ guide: g, edit: true })}
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Panel>
      {selected && (
        <GuideDetailsPanel
          guide={selected.guide}
          editInitially={selected.edit}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
