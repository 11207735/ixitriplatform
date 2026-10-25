import { AboutEditorial } from "@/features/marketplace/editorial-home";
import { BotanicalDivider } from "@/features/marketplace/botanical";
export const metadata = { title: "About IXITRI" };
export default function AboutPage() {
  return (
    <>
      <AboutEditorial page />
      <section className="pw-story-page">
        <p className="pw-eyebrow">THE IMMORTAL STAR</p>
        <h2>
          Room for imagination.
          <br />
          Space for your story.
        </h2>
        <BotanicalDivider />
        <p>
          Travel, paper, and the everyday details that stay with us: these are
          the starting points for IXITRI. Discover scrapbook papers, printable
          journal elements, social templates, and clothing design files you can
          make personal.
        </p>
        <p>
          Our current collection is a sample catalog. Product previews and
          prices are illustrative; file details, licenses, and availability must
          be confirmed on an approved Etsy listing. Clothing images show design
          mockups, and garments are not included.
        </p>
      </section>
    </>
  );
}
