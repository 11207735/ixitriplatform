import type { PlatformState } from "@/features/platform/store";
import { messageIsCurrent } from "@/features/platform/message-retention";
import { isMessageLink } from "@/features/platform/message-links";
import type { SaleConfirmation } from "@/features/platform/sale-confirmations";

export type GuideInboxItem = {
  pinned?: boolean;
  id: string;
  title: string;
  body: string;
  date: string;
  kind: "message" | "transfer" | "sale";
  link?: string;
  linkLabel?: string;
  sale?: SaleConfirmation;
};

export function getGuideInbox(
  state: Pick<
    PlatformState,
    "messages" | "transfers" | "saleConfirmations" | "messageDismissals"
  >,
  guideId: string,
): GuideInboxItem[] {
  const messages = state.messages.filter(
    (message) =>
      messageIsCurrent(message.date) &&
      (message.recipients === "all" || message.recipients.includes(guideId)),
  );
  const transferUpdates = state.transfers.filter(
    (transfer) =>
      transfer.guideId === guideId &&
      messageIsCurrent(transfer.updatedAt) &&
      !messages.some(
        (message) =>
          message.title === "Bank transfer update" &&
          message.body.includes(`reference ${transfer.reference}.`) &&
          message.date >= transfer.updatedAt,
      ),
  );
  return [
    ...messages.map((message) => ({
      id: `message-${message.id}`,
      pinned: message.pinned,
      title: message.title,
      body: message.body,
      date: message.date,
      kind:
        message.kind === "transfer" || message.title === "Bank transfer update"
          ? ("transfer" as const)
          : message.kind === "sale"
            ? ("sale" as const)
            : ("message" as const),
      link:
        message.kind === "transfer" || message.title === "Bank transfer update"
          ? "/guide/transfers"
          : message.link && isMessageLink(message.link)
            ? message.link
            : undefined,
      linkLabel:
        message.kind === "transfer" || message.title === "Bank transfer update"
          ? "View transfer history"
          : message.linkLabel || "Open link",
      sale: state.saleConfirmations?.find(
        (sale) =>
          sale.guideId === guideId && sale.id === message.saleConfirmationId,
      ),
    })),
    ...transferUpdates.map((transfer) => ({
      id: `transfer-${transfer.id}`,
      pinned: false,
      title: "Bank transfer update",
      body: `${transfer.reference} · ${transfer.status}. ${transfer.note}`,
      date: transfer.updatedAt,
      kind: "transfer" as const,
      link: "/guide/transfers",
      linkLabel: "View transfer history",
    })),
  ]
    .filter((item) => {
      const dismissedAt = state.messageDismissals?.[guideId]?.[item.id];
      return !dismissedAt || Date.parse(item.date) > Date.parse(dismissedAt);
    })
    .sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date),
    );
}
