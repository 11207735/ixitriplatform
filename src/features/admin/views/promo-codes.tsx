"use client";
import { useState, type FormEvent } from "react";
import { FileCheck2 } from "lucide-react";
import { useAdminDemo } from "../demo-context";
import type { AdminGuide } from "../types";
import { DataTable } from "../components/data-table";
import {
  BackendNotice,
  SectionIntro,
  Panel,
  SearchToolbar,
  StatusBadge,
  Modal,
  Field,
  CopyControl,
  DetailGrid,
} from "../components/primitives";
import { formatMoney } from "@/lib/format";
export function PromoCodesView() {
  const { guides, notify, log } = useAdminDemo();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<AdminGuide | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const shop = String(data.get("shop") ?? "").trim(),
      listings = String(data.get("listings") ?? "").trim(),
      evidence = String(data.get("evidence") ?? "").trim();
    if (
      !/^\d{1,30}$/.test(shop) ||
      !/^\d+(\s*,\s*\d+)*$/.test(listings) ||
      evidence.length < 10
    ) {
      setError(
        "Use numeric Etsy shop/listing IDs and an evidence review reference of at least 10 characters.",
      );
      return;
    }
    setDrafts((rows) => ({ ...rows, [selected!.id]: evidence }));
    log(
      "coupon evidence draft",
      selected!.code,
      "Local evidence note only; coupon remains unverified.",
    );
    notify(
      "Coupon review draft prepared in this page only. No evidence was authenticated; coupon stays unverified.",
    );
    setSelected(null);
  }
  return (
    <>
      <SectionIntro
        title="One guide. One permanent code."
        description="Guide referral identifiers match their Etsy coupon identifiers."
      />
      <BackendNotice>
        Registering a code does not create an Etsy coupon. Coupon creation and
        authentication require a separate supported Etsy workflow.
      </BackendNotice>
      <Panel>
        <SearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Search guide or promo code"
        >
          <select
            aria-label="Filter coupon verification"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All coupon statuses</option>
            <option value="unverified">Unverified</option>
            <option value="verified">Verified</option>
            <option value="inactive">Inactive</option>
          </select>
        </SearchToolbar>
        <DataTable
          label="Guide promo code registry"
          rows={guides.filter(
            (g) =>
              `${g.name} ${g.code}`
                .toLowerCase()
                .includes(query.toLowerCase()) &&
              (filter === "all" || filter === "unverified"),
          )}
          columns={[
            {
              key: "guide",
              label: "Guide",
              render: (g) => <strong>{g.name}</strong>,
            },
            {
              key: "code",
              label: "Promo / referral code",
              render: (g) => (
                <div>
                  <span className="ad-mono">{g.code}</span>
                  <small className="ad-cell-sub">
                    Permanent ownership · {g.id}
                  </small>
                </div>
              ),
            },
            {
              key: "coupon",
              label: "Etsy coupon",
              render: (g) => (
                <>
                  <StatusBadge status="unverified" />
                  {drafts[g.id] && (
                    <small className="ad-cell-sub">
                      Local review draft present
                    </small>
                  )}
                </>
              ),
            },
            { key: "date", label: "Created", render: (g) => g.createdAt },
            {
              key: "sales",
              label: "Verified sales (demo)",
              render: (g) => g.sales,
            },
            {
              key: "earned",
              label: "Commission total (demo)",
              render: (g) => formatMoney(g.lifetime),
            },
            {
              key: "actions",
              label: "Review",
              render: (g) => (
                <button
                  className="ad-button ad-small-button"
                  onClick={() => {
                    setSelected(g);
                    setError("");
                  }}
                >
                  <FileCheck2 size={15} /> Evidence workflow
                </button>
              ),
            },
          ]}
        />
      </Panel>
      {selected && (
        <Modal
          title="Coupon evidence review preview"
          onClose={() => setSelected(null)}
          wide
        >
          <DetailGrid
            items={[
              ["Guide", selected.name],
              ["Permanent identifier", selected.code],
              [
                "Coupon verification",
                <StatusBadge status="unverified" key="status" />,
              ],
            ]}
          />
          <CopyControl value={selected.code} label="Copy code" />
          <ol className="ad-workflow">
            <li>
              Create the equivalent coupon separately using a supported Etsy
              workflow.
            </li>
            <li>
              Obtain authentic shop/coupon evidence including listing
              applicability and expiry.
            </li>
            <li>
              An authorized server reviewer validates the evidence and records
              an audit decision.
            </li>
          </ol>
          <BackendNotice>
            No evidence upload, validation or active-coupon claim occurs in this
            preview. Enter sample references only.
          </BackendNotice>
          <form className="ad-form" onSubmit={submit}>
            {error && (
              <p className="ad-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="ad-form-grid">
              <Field label="Etsy shop ID">
                <input name="shop" inputMode="numeric" required />
              </Field>
              <Field label="Applicable Etsy listing IDs">
                <input
                  name="listings"
                  required
                  placeholder="123456789, 987654321"
                />
              </Field>
            </div>
            <Field label="Evidence review reference (sample only)">
              <textarea
                name="evidence"
                defaultValue={drafts[selected.id]}
                required
                minLength={10}
                maxLength={2000}
                rows={3}
              />
            </Field>
            <div className="ad-form-grid">
              <Field label="Coupon created date">
                <input name="created" type="date" required max="2026-10-10" />
              </Field>
              <Field label="Expiry date (optional)">
                <input name="expiry" type="date" min="2026-10-10" />
              </Field>
            </div>
            <div className="ad-dialog-actions">
              <button
                className="ad-button"
                type="button"
                onClick={() => setSelected(null)}
              >
                Cancel
              </button>
              <button className="ad-button ad-primary" type="submit">
                Prepare demo review draft
              </button>
              <button
                className="ad-button"
                disabled
                title="Requires authentic evidence and administrator authorization"
              >
                Verify coupon · backend required
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
