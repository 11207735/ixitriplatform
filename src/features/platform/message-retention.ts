import type { PlatformState } from "./store";

export const MESSAGE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export function deleteAdminMessage(
  state: PlatformState,
  id: string,
): PlatformState {
  const message = state.messages.find((item) => item.id === id);
  if (!message) return state;
  const messageDismissals = { ...state.messageDismissals };
  if (message.kind === "transfer" || message.title === "Bank transfer update") {
    for (const transfer of state.transfers) {
      if (
        (message.recipients === "all" ||
          message.recipients.includes(transfer.guideId)) &&
        message.body.includes(`reference ${transfer.reference}.`)
      ) {
        messageDismissals[transfer.guideId] = {
          ...messageDismissals[transfer.guideId],
          [`transfer-${transfer.id}`]: new Date().toISOString(),
        };
      }
    }
  }
  return {
    ...state,
    messages: state.messages.filter((item) => item.id !== id),
    messageDismissals,
  };
}
export function messageIsCurrent(date: string, now = Date.now()) {
  const timestamp = Date.parse(date);
  return Number.isFinite(timestamp) && timestamp > now - MESSAGE_RETENTION_MS;
}
/** Only message history expires. Financial records and counters stay intact. */
export function expireMessageHistory(
  state: PlatformState,
  now = Date.now(),
): PlatformState {
  const messages = state.messages.filter((message) =>
    messageIsCurrent(message.date, now),
  );
  const dismissals = state.messageDismissals ?? {};
  let changed = messages.length !== state.messages.length;
  const messageDismissals = Object.fromEntries(
    Object.entries(dismissals).flatMap(([guideId, entries]) => {
      const retained = Object.entries(entries).filter(([, date]) =>
        messageIsCurrent(date, now),
      );
      if (retained.length !== Object.keys(entries).length) changed = true;
      return retained.length ? [[guideId, Object.fromEntries(retained)]] : [];
    }),
  );
  return changed ? { ...state, messages, messageDismissals } : state;
}
