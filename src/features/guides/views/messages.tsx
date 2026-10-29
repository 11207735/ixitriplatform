"use client";

import Link from "next/link";
import { Inbox, Landmark, Mail, ShoppingBag } from "lucide-react";
import { usePlatform } from "@/features/platform/store";
import { getGuideInbox } from "../inbox";
import { MessageAction } from "../components/message-action";
import { SaleDetails } from "../components/sale-details";

export function GuideMessages() {
  const state = usePlatform();
  const guide =
    state.guides.find((item) => item.id === state.selectedGuide) ??
    state.guides[0];
  const updates = getGuideInbox(state, guide.id);

  return (
    <section className="gd-subpage gd-inbox">
      <p className="gd-kicker">NEWS, UPDATES & A HELPING HAND</p>
      <h1>IXITRI Support</h1>
      <p>
        Your messages, partner news and payment updates, together in one place.
      </p>
      <div className="gd-section-title gd-inbox-heading">
        <h2>Messages & updates</h2>
        <span className="gd-fine-print">Pinned first · kept for 30 days</span>
      </div>
      {updates.length ? (
        <div className="gd-inbox-list">
          {updates.map((update, index) => (
            <article
              className={`gd-transfer-card gd-inbox-card${index === 0 ? " gd-transfer-latest" : ""}`}
              key={update.id}
            >
              <header className="gd-inbox-card-header">
                <span className="gd-navigation-icon" aria-hidden="true">
                  {update.kind === "transfer" ? (
                    <Landmark size={22} />
                  ) : update.kind === "sale" ? (
                    <ShoppingBag size={22} />
                  ) : (
                    <Mail size={22} />
                  )}
                </span>
                <div>
                  <div className="gd-inbox-meta">
                    <p className="gd-inbox-sender">IXITRI Support</p>
                    {update.pinned && (
                      <span className="gd-inbox-latest">Pinned</span>
                    )}
                    {index === 0 && !update.pinned && (
                      <span className="gd-inbox-latest">Latest</span>
                    )}
                  </div>
                  <h3>{update.title}</h3>
                </div>
              </header>
              {update.sale ? (
                <>
                  <p className="gd-inbox-body">
                    {update.sale.quantity}{" "}
                    {update.sale.quantity === 1 ? "sale" : "sales"} confirmed by
                    Admin using your promo code.
                  </p>
                  <SaleDetails sale={update.sale} />
                  <p className="gd-sale-payout-status">
                    Earnings are pending payout review.
                  </p>
                </>
              ) : (
                <>
                  <p className="gd-inbox-body">{update.body}</p>
                  <time dateTime={update.date}>
                    {new Date(update.date).toLocaleString("en", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                </>
              )}
              <MessageAction update={update} />
            </article>
          ))}
        </div>
      ) : (
        <div className="gd-empty">
          <Inbox size={30} />
          <strong>You’re all caught up</strong>
          <p>
            New messages, partner news and updates from IXITRI Support will
            appear here.
          </p>
        </div>
      )}
      <Link prefetch={false} href="/guide/transfers" className="gd-text-link">
        View transfer history
      </Link>
    </section>
  );
}
