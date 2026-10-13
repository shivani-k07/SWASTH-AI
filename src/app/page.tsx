import { Nav } from "@/components/landing/nav";
import { Hero } from "@/components/landing/hero";
import { Story } from "@/components/landing/story";
import { How } from "@/components/landing/how";
import { Grounding } from "@/components/landing/grounding";
import { Compare } from "@/components/landing/compare";
import { Metrics } from "@/components/landing/metrics";
import { Cta } from "@/components/landing/cta";
import { Footer } from "@/components/landing/footer";

export default function LandingPage() {
  return (
    <main className="relative flex-1 bg-ink text-paper">
      <Nav />
      <Hero />
      <Story />
      <How />
      <Grounding />
      <Compare />
      <Metrics />
      <Cta />
      <Footer />
    </main>
  );
}
