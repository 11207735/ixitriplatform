import type { Metadata } from "next";
import { LandingHome } from "./landing-home";

export const metadata: Metadata = {
  title: { absolute: "IXITRI — The Immortal star" },
  description: "IXITRI — The Immortal star.",
};

export default function Home() {
  return <LandingHome />;
}
