"use client";
import { useEffect, useState } from "react";
import { usePlatform, updatePlatform } from "./store";
import { GuideCard } from "./guide-card";
import { getGuideInbox } from "@/features/guides/inbox";
import { MessageAction } from "@/features/guides/components/message-action";
import { useSharedGuideMode } from "./guide-context";
export function GuideProfilePreview() {
  const state = usePlatform();
  const shared = useSharedGuideMode();
  if (shared) return null;
  return (
    <label className="ix-guide-selector">
      Local demo profile
      <select
        aria-label="Guide profile preview"
        value={state.selectedGuide}
        onChange={(event) =>
          updatePlatform((current) => ({
            ...current,
            selectedGuide: event.target.value,
          }))
        }
      >
        {state.guides.map((guide) => (
          <option value={guide.id} key={guide.id}>
            {guide.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function GuideUpdates() {
  const state = usePlatform();
  const shared = useSharedGuideMode();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const messages = getGuideInbox(state, guide.id);
  const gifts = state.gifts.filter(
    (g) => g.active && (!today || (g.start <= today && g.end >= today)),
  );
  const card = state.cards[guide.id];
  return (
    <section className="ix-guide-updates">
      <GuideProfilePreview />
      <p>
        <strong>{guide.name}</strong> · {guide.status} · {guide.email}
      </p>
      {guide.status !== "approved" && (
        <p>
          Your application is {guide.status}. QR cards are available after Admin
          approval.
        </p>
      )}
      <div className="ix-profile-columns">
        <section>
          <h3>Gifts to work toward</h3>
          {!gifts.length && <p>No current gift challenge. Check back soon.</p>}
          {gifts.map((g) => (
            <article className="ix-message" key={g.id}>
              <small>
                Gift of the {g.period} · {g.start} – {g.end}
              </small>
              <h4>{g.title}</h4>
              <p>{g.rules}</p>
            </article>
          ))}
        </section>
        <section>
          <h3>Messages from Admin</h3>
          {!messages.length && <p>No messages yet.</p>}
          {messages.map((m) => (
            <article className="ix-message" key={m.id}>
              <strong>
                {m.pinned ? "Pinned · " : ""}
                {m.title}
              </strong>
              <small>{new Date(m.date).toLocaleString()}</small>
              <p>{m.body}</p>
              <MessageAction update={m} />
            </article>
          ))}
        </section>
      </div>
      {guide.status === "approved" && card?.enabled ? (
        <GuideCard guide={guide} design={card} />
      ) : (
        <p>Admin has not published a printable QR card for this profile yet.</p>
      )}
      <p className="pk-muted">
        {shared
          ? "Your dashboard shows the latest updates saved by Admin."
          : "This selected profile previews local applications and updates. Dashboard data follows the selected guide and is stored in this browser."}
      </p>
    </section>
  );
}
export function GuidePresence() {
  const state = usePlatform();
  const shared = useSharedGuideMode();
  const id = state.selectedGuide;
  useEffect(() => {
    if (shared) return;
    const session = crypto.randomUUID();
    const heartbeat = () => {
      try {
        updatePlatform((s) => ({
          ...s,
          presence: {
            ...s.presence,
            [id]: { ...s.presence[id], [session]: Date.now() },
          },
        }));
      } catch {
        /* Storage unavailable; presence stays unknown. */
      }
    };
    const leave = () => {
      try {
        updatePlatform((s) => {
          const sessions = { ...s.presence[id] };
          delete sessions[session];
          return { ...s, presence: { ...s.presence, [id]: sessions } };
        });
      } catch {}
    };
    const visibility = () => {
      heartbeat();
    };
    visibility();
    const timer = setInterval(() => {
      heartbeat();
    }, 15000);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", leave);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [id, shared]);
  return null;
}
