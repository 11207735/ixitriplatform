import { GuideApplicationsView } from "./applications";
import { PlatformView } from "./platform";
import { ProductsView } from "./products";
import { PlatformEditView, GuideShopsView } from "./shop-management";
import { GuidesView } from "./guides";
import { GuideAccountsView } from "./guide-accounts";
import { PromoCodesView } from "./promo-codes";
import { OrdersView } from "./orders";
import { FinancialView } from "./finances";
import { BankTransfersView } from "./bank-transfers";
import { GuideWalletsView } from "./guide-wallets";
import { AnalyticsView } from "./analytics";
import { ConfirmSalesView } from "./confirm-sales";
import {
  LanguagesView,
  PreferencesView,
  AuditLogsView,
  LogoutView,
} from "./system";
export function AdminSection({ section }: { section: string }) {
  switch (section) {
    case "confirm-sales":
      return <ConfirmSalesView />;
    case "applications":
      return <GuideApplicationsView />;
    case "platform":
      return <PlatformEditView />;
    case "guide-shops":
      return <GuideShopsView />;
    case "gifts":
    case "messages":
    case "qr-cards":
      return <PlatformView section={section} />;
    case "products":
      return <ProductsView />;
    case "guides":
      return <GuidesView />;
    case "guide-accounts":
      return <GuideAccountsView />;
    case "guide-performance":
      return <GuidesView performance />;
    case "promo-codes":
      return <PromoCodesView />;
    case "etsy-orders":
      return <OrdersView />;
    case "wallets":
      return <GuideWalletsView />;
    case "commissions":
      return <FinancialView />;
    case "payouts":
      return <BankTransfersView />;
    case "referrals":
    case "traffic":
    case "sales":
    case "reports":
      return <AnalyticsView kind={section} />;
    case "languages":
      return <LanguagesView />;
    case "settings":
      return <PreferencesView />;
    case "profile":
      return <PreferencesView profile />;
    case "audit-logs":
      return <AuditLogsView />;
    case "logout":
      return <LogoutView />;
    default:
      return null;
  }
}
