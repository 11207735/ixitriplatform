import Image from "next/image";
import { BotanicalDivider } from "@/features/marketplace/botanical";
export const metadata = { title: "Morocco Activities" };
const destinations = [
  {
    name: "Marrakech",
    image: "/marketplace/destination-0.png",
    text: "Courtyards, medina walks, and creative inspiration.",
  },
  {
    name: "Essaouira",
    image: "/marketplace/destination-2.png",
    text: "Ocean light, coastal streets, and a slower rhythm.",
  },
  {
    name: "Atlas Mountains",
    image: "/marketplace/destination-4.png",
    text: "Mountain landscapes and moments worth remembering.",
  },
];
export default function ActivitiesPage() {
  return (
    <>
      <div className="pw-page-heading">
        <p className="pw-eyebrow">MOROCCO, THROUGH CURIOUS EYES</p>
        <h1>Activities</h1>
        <BotanicalDivider />
        <p>
          Places that inspire stories. A thoughtful introduction to discovering
          Morocco.
        </p>
        <span className="pw-coming-soon">
          COMING SOON · No activities are available to book.
        </span>
      </div>
      <section
        className="pw-activity-grid"
        aria-label="Destination inspiration"
      >
        {destinations.map((destination) => (
          <article key={destination.name}>
            <Image
              src={destination.image}
              alt={`${destination.name} — illustrative destination imagery`}
              width={600}
              height={400}
            />
            <h2>{destination.name}</h2>
            <p>{destination.text}</p>
          </article>
        ))}
      </section>
      <p className="pw-activity-note">
        Destination imagery is illustrative. These are places for inspiration,
        not tour listings or confirmed itineraries.
      </p>
    </>
  );
}
