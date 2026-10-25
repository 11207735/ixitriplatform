import styles from "./page.module.css";

export default function PartnersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={`partner-app ${styles.page}`}>{children}</div>;
}
