import {
  LayoutDashboard,
  BookOpen,
  Users,
  Store,
  CircleDollarSign,
  Wallet,
  Mail,
  PanelsTopLeft,
  UserRoundCheck,
  ContactRound,
  type LucideIcon,
} from "lucide-react";
export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}
export const navigation: { label: string; items: AdminNavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        href: "/admin",
        icon: LayoutDashboard,
        description: "Your guide partner platform at a glance.",
      },
      {
        label: "Platform Edit",
        href: "/admin/platform",
        icon: PanelsTopLeft,
        description: "Preview the IXITRI Partner Space.",
      },
      {
        label: "Guide Shops",
        href: "/admin/guide-shops",
        icon: Store,
        description:
          "Manage one shared shop, design and collections for all guides.",
      },
      {
        label: "Products",
        href: "/admin/products",
        icon: BookOpen,
        description: "Manage products, Etsy prices and fixed commissions.",
      },
      {
        label: "Confirm sell",
        href: "/admin/confirm-sales",
        icon: CircleDollarSign,
        description: "Find a guide by promo code and confirm their sales.",
      },
      {
        label: "Orders",
        href: "/admin/etsy-orders",
        icon: BookOpen,
        description: "Review confirmed guide sales and Etsy order records.",
      },
      {
        label: "Tour Guides",
        href: "/admin/guides",
        icon: Users,
        description: "Review guide profiles and account status.",
      },
      {
        label: "Guide Accounts",
        href: "/admin/guide-accounts",
        icon: ContactRound,
        description:
          "Find guide registration details and help with password recovery.",
      },
      {
        label: "Commissions",
        href: "/admin/commissions",
        icon: CircleDollarSign,
        description: "Manage fixed product commissions and earning records.",
      },
      {
        label: "Guide Wallets",
        href: "/admin/wallets",
        icon: Wallet,
        description: "Review weekly earnings, monthly progress and transfers.",
      },
      {
        label: "Guide Applications",
        href: "/admin/applications",
        icon: UserRoundCheck,
        description:
          "Review applications, copy verification codes and approve guides.",
      },
      {
        label: "Guide Messaging & Performance Tips",
        href: "/admin/messages",
        icon: Mail,
        description: "Send targeted messages and tips by guide activity.",
      },
    ],
  },
];
export const adminItems = navigation.flatMap((group) => group.items);
// Existing bookmarked tools remain reachable without adding them to navigation.
export const adminSections = [
  ...new Set([
    ...adminItems
      .filter((item) => item.href !== "/admin")
      .map((item) => item.href.split("/").at(-1)!),
    "payouts",
    "gifts",
    "qr-cards",
    "languages",
    "settings",
    "profile",
    "audit-logs",
    "logout",
    "promo-codes",
    "etsy-orders",
    "referrals",
    "traffic",
    "sales",
    "reports",
    "guide-performance",
  ]),
];
