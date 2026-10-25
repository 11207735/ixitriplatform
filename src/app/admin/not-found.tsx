import Link from "next/link";
export default function AdminNotFound() {
  return (
    <section className="ad-panel ad-empty">
      <h2>Workspace page not found</h2>
      <p>This admin section does not exist.</p>
      <Link href="/admin" className="ad-button ad-primary">
        Back to overview
      </Link>
    </section>
  );
}
