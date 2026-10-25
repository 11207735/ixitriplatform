"use client";

import { NumericValue } from "@/components/ui/numeric-value";
import { Landmark, Clock3, CheckCheck, CircleAlert } from "lucide-react";
import type { BankTransfer } from "@/features/platform/transfers";
import { formatMoney } from "@/lib/format";

export function TransferList({
  transfers,
  compact = false,
}: {
  transfers: BankTransfer[];
  compact?: boolean;
}) {
  if (!transfers.length)
    return (
      <div className="gd-empty">
        <Landmark size={28} />
        <strong>No bank transfers yet</strong>
        <p>Your transfer details and messages from IXITRI will appear here.</p>
      </div>
    );
  const latestFirst = [...transfers].sort(
    (a, b) =>
      b.updatedAt.localeCompare(a.updatedAt) ||
      b.createdAt.localeCompare(a.createdAt) ||
      b.paidAt.localeCompare(a.paidAt),
  );
  return (
    <div className="gd-transfer-list">
      {(compact ? latestFirst.slice(0, 3) : latestFirst).map(
        (transfer, index) => {
          const Icon =
            transfer.status === "paid"
              ? CheckCheck
              : transfer.status === "processing"
                ? Clock3
                : CircleAlert;
          return (
            <article
              className={`gd-transfer-card${index === 0 ? " gd-transfer-latest" : ""}`}
              key={transfer.id}
            >
              {index === 0 && (
                <p className="gd-transfer-latest-label">Latest update</p>
              )}
              <header>
                <span
                  className={`gd-transfer-status gd-transfer-${transfer.status}`}
                >
                  <Icon size={17} />
                  {transfer.status === "paid"
                    ? "Paid"
                    : transfer.status === "processing"
                      ? "Processing"
                      : "Failed"}
                </span>
                <strong>
                  <NumericValue value={formatMoney(transfer.amount)} />
                </strong>
              </header>
              <dl>
                <div>
                  <dt>Transfer date</dt>
                  <dd>{transfer.paidAt}</dd>
                </div>
                <div>
                  <dt>Bank account</dt>
                  <dd>
                    {transfer.bankName} · •••• {transfer.accountLastFour}
                  </dd>
                </div>
                <div>
                  <dt>Reference</dt>
                  <dd>{transfer.reference}</dd>
                </div>
              </dl>
              <p className="gd-transfer-note">
                <strong>Message from IXITRI</strong>
                {transfer.note}
              </p>
              {!compact && (
                <small>
                  Last updated{" "}
                  {new Date(transfer.updatedAt).toLocaleString("en", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </small>
              )}
            </article>
          );
        },
      )}
    </div>
  );
}
