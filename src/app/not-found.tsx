import { SiteShell } from "@/components/layout/site-shell";
import { ButtonLink } from "@/components/ui/button";
export default function NotFound() {
  return (
    <SiteShell>
      <section className="container page-section">
        <p className="eyebrow">NOT FOUND</p>
        <h1>This path is still undiscovered.</h1>
        <p className="muted">The page or guide code could not be found.</p>
        <ButtonLink href="/">Back to IXITRI</ButtonLink>
      </section>
    </SiteShell>
  );
}
