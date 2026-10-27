"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  usePlatform,
  updatePlatform,
  auditEntry,
  defaultCard,
  type Gift,
} from "@/features/platform/store";
import { ImageUpload } from "@/features/platform/image-upload";
import { GuideCard } from "@/features/platform/guide-card";
import { SectionIntro, Panel, Field } from "../components/primitives";
import { useAdmin } from "../admin-context";
import { deleteAdminMessage } from "@/features/platform/message-retention";
import { isMessageLink } from "@/features/platform/message-links";

export function PlatformView({ section }: { section: string }) {
  const state = usePlatform();
  const { shared } = useAdmin();
  const [feedback, setFeedback] = useState("");
  const [selected, setSelected] = useState(state.guides[0]?.id ?? "");
  const [recipient, setRecipient] = useState("all");
  const [chosen, setChosen] = useState<string[]>([]);
  const [audience, setAudience] = useState("all");
  const [messageTitle, setMessageTitle] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const visibleGuides = state.guides.filter((item) => {
    const active =
      item.status === "approved" &&
      (state.saleConfirmations ?? []).some((sale) => sale.guideId === item.id);
    return audience === "all" || (audience === "active" ? active : !active);
  });
  const [artwork, setArtwork] = useState<string | null>(null);
  const [editingGift, setEditingGift] = useState<Gift | null>(null);
  const guide = state.guides.find((g) => g.id === selected);
  const design = state.cards[selected] ?? defaultCard;
  function persist(
    action: string,
    change: Parameters<typeof updatePlatform>[0],
  ) {
    try {
      updatePlatform((s) => {
        const next = change(s);
        return {
          ...next,
          audit: [
            auditEntry(action, section, "Saved in local workspace"),
            ...next.audit,
          ],
        };
      });
      setFeedback(
        shared
          ? "Settings updated. Check the server save status."
          : "Saved in this browser. Guide profiles now show the update.",
      );
    } catch {
      setFeedback("Could not save: browser storage is full or unavailable.");
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const val = (key: string) => String(data.get(key) ?? "").trim();
    if (section === "platform")
      persist("platform edited", (s) => ({
        ...s,
        settings: {
          name: val("name"),
          headline: val("headline"),
          description: val("description"),
          supportEmail: val("supportEmail"),
        },
      }));
    if (section === "messages") {
      if (val("link") && !isMessageLink(val("link"))) {
        setFeedback("Use a local page path or a valid HTTPS link.");
        return;
      }
      const recipients =
        recipient === "selected"
          ? chosen.filter((id) => visibleGuides.some((item) => item.id === id))
          : audience === "all"
            ? "all"
            : visibleGuides.map((item) => item.id);
      if (recipients !== "all" && !recipients.length) {
        setFeedback("Choose at least one guide in this category.");
        return;
      }
      persist("message sent", (s) => ({
        ...s,
        messages: [
          {
            id: crypto.randomUUID(),
            title: val("title"),
            body: val("body"),
            kind: "message",
            pinned: data.get("pinned") === "on",
            link: val("link") || undefined,
            linkLabel: val("link")
              ? val("linkLabel") || "Open link"
              : undefined,
            recipients,
            date: new Date().toISOString(),
          },
          ...s.messages,
        ],
      }));
    }
    if (section === "gifts") {
      if (val("end") < val("start")) {
        setFeedback("The end date must be on or after the start date.");
        return;
      }
      const gift: Gift = {
        id: editingGift?.id ?? crypto.randomUUID(),
        title: val("title"),
        period: val("period") as Gift["period"],
        start: val("start"),
        end: val("end"),
        rules: val("rules"),
        active: data.get("active") === "on",
      };
      persist("gift published", (s) => ({
        ...s,
        gifts: [gift, ...s.gifts.filter((g) => g.id !== gift.id)],
      }));
      setEditingGift(null);
      form.reset();
    }
    if (section === "qr-cards" && guide)
      persist("QR card assigned", (s) => ({
        ...s,
        cards: {
          ...s.cards,
          [selected]: {
            title: val("title"),
            subtitle: val("subtitle"),
            color: val("color"),
            artwork: artwork ?? design.artwork,
            enabled: data.get("enabled") === "on",
          },
        },
      }));
  }
  const titles: Record<string, string> = {
    platform: "Edit your platform",
    gifts: "Gifts & guide challenges",
    messages: "Guide Messaging & Performance Tips",
    "qr-cards": "Printable guide QR cards",
  };
  return (
    <>
      <SectionIntro
        title={titles[section]}
        description={
          shared
            ? "Storefront settings are shared across devices. Product and guide settings update the connected shops."
            : "Changes are shared with Guide profiles in this browser. Production accounts and cross-device delivery require a backend."
        }
      />
      {feedback && (
        <p className="ad-notice" role="status">
          {feedback}
        </p>
      )}
      <Panel
        title={
          section === "messages"
            ? "Send a message"
            : section === "gifts"
              ? editingGift
                ? "Edit gift"
                : "Create a gift"
              : "Platform editor"
        }
      >
        <form
          className="ad-form ad-form-padded"
          onSubmit={submit}
          key={`${section}-${selected}-${editingGift?.id ?? "new"}`}
        >
          {section === "platform" && (
            <>
              <Field label="Platform name">
                <input
                  name="name"
                  required
                  maxLength={80}
                  defaultValue={state.settings.name}
                />
              </Field>
              <Field label="Homepage headline">
                <input
                  name="headline"
                  required
                  maxLength={150}
                  defaultValue={state.settings.headline}
                />
              </Field>
              <Field label="Homepage description">
                <textarea
                  name="description"
                  required
                  maxLength={1000}
                  defaultValue={state.settings.description}
                />
              </Field>
              <Field label="Support email">
                <input
                  name="supportEmail"
                  type="email"
                  defaultValue={state.settings.supportEmail}
                />
              </Field>
              <div className="ad-action-list">
                <Link href="/admin/products">Edit products & images →</Link>
                <Link href="/admin/languages">Edit translations →</Link>
                <Link href="/admin/gifts">Edit gifts →</Link>
                <Link href="/admin/messages">Send guide messages →</Link>
                <Link href="/admin/qr-cards">Design guide cards →</Link>
                <Link href="/admin/settings">Operational settings →</Link>
              </div>
            </>
          )}
          {section === "messages" && (
            <>
              <Field label="Guide activity category">
                <select
                  value={audience}
                  onChange={(event) => {
                    setAudience(event.target.value);
                    setChosen([]);
                  }}
                >
                  <option value="all">All guides</option>
                  <option value="active">Active / High Performance</option>
                  <option value="inactive">Inactive / Low Activity</option>
                </select>
              </Field>
              <p className="ad-muted">
                {visibleGuides.length} guides in this category. Active guides
                have an approved account and recorded sale confirmations.
              </p>
              <div
                className="ad-performance-tips"
                role="group"
                aria-label="Performance tip templates"
              >
                <button
                  type="button"
                  className="ad-button"
                  onClick={() => {
                    setMessageTitle("Thank you for your great work");
                    setMessageBody(
                      "Thank you for sharing IXITRI with travelers. Keep sharing your QR code and highlight your favorite products.",
                    );
                  }}
                >
                  Thank active guides
                </button>
                <button
                  type="button"
                  className="ad-button"
                  onClick={() => {
                    setMessageTitle("A little inspiration for this week");
                    setMessageBody(
                      "Try sharing your personal QR code at the end of each tour. Introduce one favorite product and invite travelers to explore your IXITRI shop. We are here to help.",
                    );
                  }}
                >
                  Encourage sharing
                </button>
              </div>
              <Field label="Send to">
                <select
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                >
                  <option value="all">
                    {audience === "all"
                      ? "All guides"
                      : "All guides in this category"}
                  </option>
                  <option value="selected">Choose guides</option>
                </select>
              </Field>
              {recipient === "selected" && (
                <fieldset className="ad-fieldset">
                  <legend>Message recipients</legend>
                  {visibleGuides.map((g) => (
                    <label className="ad-check" key={g.id}>
                      <input
                        type="checkbox"
                        aria-label={g.name}
                        checked={chosen.includes(g.id)}
                        onChange={(e) =>
                          setChosen((ids) =>
                            e.target.checked
                              ? [...ids, g.id]
                              : ids.filter((id) => id !== g.id),
                          )
                        }
                      />
                      <span>
                        {g.name}
                        <small className="ad-cell-sub">
                          {(state.saleConfirmations ?? [])
                            .filter((sale) => sale.guideId === g.id)
                            .reduce(
                              (total, sale) => total + sale.quantity,
                              0,
                            )}{" "}
                          confirmed sales · {g.status}
                        </small>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
              <label className="ad-check">
                <input name="pinned" type="checkbox" /> Pin this message in the
                guide dashboard
              </label>
              <p className="ad-muted">
                Messages, including pinned messages, are automatically deleted
                after 30 days from guide and Admin history. Sales, earnings and
                transfer records are kept.
              </p>
              <Field label="Message title">
                <input
                  name="title"
                  required
                  maxLength={120}
                  value={messageTitle}
                  onChange={(event) => setMessageTitle(event.target.value)}
                />
              </Field>
              <Field label="Message">
                <textarea
                  name="body"
                  required
                  maxLength={3000}
                  rows={5}
                  value={messageBody}
                  onChange={(event) => setMessageBody(event.target.value)}
                />
              </Field>
              <Field
                label="Message link (optional)"
                hint="Use a page path such as /guide/transfers or a full HTTPS URL."
              >
                <input
                  name="link"
                  maxLength={2000}
                  placeholder="https://example.com/details"
                />
              </Field>
              <Field label="Link button text (optional)">
                <input
                  name="linkLabel"
                  maxLength={80}
                  placeholder="View details"
                />
              </Field>
            </>
          )}
          {section === "gifts" && (
            <>
              <Field label="Gift title">
                <input
                  name="title"
                  required
                  maxLength={120}
                  defaultValue={editingGift?.title}
                />
              </Field>
              <Field label="Challenge period">
                <select
                  name="period"
                  defaultValue={editingGift?.period ?? "week"}
                >
                  <option value="week">This week</option>
                  <option value="month">This month</option>
                  <option value="year">This year</option>
                </select>
              </Field>
              <div className="ad-form-grid">
                <Field label="Start date">
                  <input
                    name="start"
                    type="date"
                    required
                    defaultValue={editingGift?.start}
                  />
                </Field>
                <Field label="End date">
                  <input
                    name="end"
                    type="date"
                    required
                    defaultValue={editingGift?.end}
                  />
                </Field>
              </div>
              <Field label="How to win">
                <textarea
                  name="rules"
                  required
                  rows={3}
                  maxLength={2000}
                  defaultValue={editingGift?.rules}
                  placeholder="Describe eligibility, targets and how the winner is selected"
                />
              </Field>
              <label className="ad-check">
                <input
                  name="active"
                  type="checkbox"
                  defaultChecked={editingGift?.active ?? true}
                />
                Show on guide profiles
              </label>
            </>
          )}
          {section === "qr-cards" && (
            <>
              <Field label="Guide for QR card">
                <select
                  value={selected}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    setArtwork(null);
                  }}
                >
                  {state.guides.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Card headline">
                <input
                  name="title"
                  required
                  maxLength={70}
                  defaultValue={design.title}
                />
              </Field>
              <Field label="Card subtitle">
                <input
                  name="subtitle"
                  required
                  maxLength={100}
                  defaultValue={design.subtitle}
                />
              </Field>
              <Field label="Card color">
                <input type="color" name="color" defaultValue={design.color} />
              </Field>
              <ImageUpload
                label="Upload card artwork from device"
                value={artwork ?? design.artwork}
                onChange={setArtwork}
              />
              <label className="ad-check">
                <input
                  type="checkbox"
                  name="enabled"
                  defaultChecked={design.enabled}
                />
                Make this card available to the guide
              </label>
              <p className="ad-muted">
                The guide’s unique QR and name are added automatically. Their QR
                opens the shared shop with their assigned referral code.
              </p>
            </>
          )}
          <div className="ad-dialog-actions">
            <button type="submit" className="ad-button ad-primary">
              {section === "messages"
                ? "Send message"
                : section === "gifts"
                  ? "Publish gift"
                  : "Save changes"}
            </button>
            {editingGift && (
              <button
                type="button"
                className="ad-button"
                onClick={() => setEditingGift(null)}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </Panel>
      {section === "qr-cards" && guide && (
        <GuideCard guide={guide} design={design} />
      )}
      {section === "gifts" &&
        state.gifts.map((gift) => (
          <Panel
            key={gift.id}
            title={gift.title}
            subtitle={`${gift.period} · ${gift.start} – ${gift.end}`}
          >
            <div className="ad-form-padded">
              <p>{gift.rules}</p>
              <p>{gift.active ? "Visible to guides" : "Hidden"}</p>
              <button
                className="ad-button"
                onClick={() => setEditingGift(gift)}
              >
                Edit gift
              </button>
              <button
                className="ad-button"
                onClick={() =>
                  persist("gift visibility changed", (s) => ({
                    ...s,
                    gifts: s.gifts.map((g) =>
                      g.id === gift.id ? { ...g, active: !g.active } : g,
                    ),
                  }))
                }
              >
                {gift.active ? "Hide gift" : "Show gift"}
              </button>
            </div>
          </Panel>
        ))}
      {section === "messages" && (
        <Panel title="Sent messages">
          <div className="ad-form-padded">
            {!state.messages.length && <p>No messages sent yet.</p>}
            {state.messages.map((m) => (
              <article className="ix-message" key={m.id}>
                <strong>
                  {m.pinned ? "Pinned · " : ""}
                  {m.title}
                </strong>
                <button
                  type="button"
                  className="ad-button"
                  onClick={() =>
                    persist("message pin changed", (s) => ({
                      ...s,
                      messages: s.messages.map((item) =>
                        item.id === m.id
                          ? { ...item, pinned: !item.pinned }
                          : item,
                      ),
                    }))
                  }
                >
                  {m.pinned ? "Unpin message" : "Pin message"}
                </button>
                <button
                  type="button"
                  className="ad-button ad-danger-outline"
                  aria-label={`Delete message: ${m.title}`}
                  onClick={() =>
                    persist("message deleted", (s) =>
                      deleteAdminMessage(s, m.id),
                    )
                  }
                >
                  Delete message
                </button>
                <small>
                  {new Date(m.date).toLocaleString()} ·{" "}
                  {m.recipients === "all"
                    ? "All guides"
                    : m.recipients
                        .map(
                          (id) =>
                            state.guides.find((g) => g.id === id)?.name ?? id,
                        )
                        .join(", ")}
                </small>
                <p>{m.body}</p>
              </article>
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}
