import { LayoutDashboard, QrCode, Landmark } from "lucide-react";
export const guideNavigation = [
  {
    href: "/guide",
    label: "Overview",
    description: "Dashboard stats, sales & earnings",
    icon: LayoutDashboard,
  },
  {
    href: "/guide/qr",
    label: "My QR & promo code",
    description: "Shareable QR code and partner link",
    icon: QrCode,
  },
  {
    href: "/guide/transfers",
    label: "Bank transfers",
    description: "Payout history & bank account details",
    icon: Landmark,
  },
];
