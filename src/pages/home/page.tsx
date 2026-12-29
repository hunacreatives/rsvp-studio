import { useRef } from "react";
import { usePauseOffscreen } from "@/lib/usePauseOffscreen";
import AnnouncementBar from "./components/AnnouncementBar";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ValueProps from "./components/ValueProps";
import HolidaySlides from "./components/HolidaySlides";
import QuizBand from "./components/QuizBand";
import { quizOpen } from "@/lib/quiz2027";
import IncludedGrid from "./components/IncludedGrid";
import ImageBand from "./components/ImageBand";
import HowItWorks from "./components/HowItWorks";
import Testimonials from "./components/Testimonials";
import ThreeWays from "./components/ThreeWays";
import FinalCta from "./components/FinalCta";
import QuestionsAnswered from "./components/QuestionsAnswered";
import FooterSection from "./components/FooterSection";

export default function Home() {
  const main = useRef<HTMLElement | null>(null);
  usePauseOffscreen(main);
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      {/* apple.com's home page: below the hero, each section is its own full-width tile (light warm
          grey, or the band's photo) with a thin white gap between tiles. Sections read --tile-bg. */}
      {/* mb-3: the same white gap before the footer as between tiles, so the last photo band doesn't run into it. */}
      <main ref={main} className="mb-3 flex flex-col gap-3" style={{ ["--tile-bg" as string]: "#f9f9f1" }}>
        <Hero />
        {/* The 2027 quiz from Dec 28; until then Bunot (HolidaySlides). PickleballBand.tsx is kept for next time. */}
        {quizOpen() ? <QuizBand /> : <HolidaySlides />}
        <ValueProps />
        <ImageBand
          title={
            <>
              Your celebration is{" "}
              <br className="hidden sm:inline" />
              our celebration, too.
            </>
          }
          subtitle={
            <>
              We design your event website with you, <br />
              or you build your own in&nbsp;minutes.
            </>
          }
          ctaLabel="Explore more of our services"
          ctaTo="/services"
          slides={[
            { src: "/home/band-celebration.webp", shade: 0.24 },
            { src: "/home/band-veil.webp", shade: 0.5, tint: "96,76,60" },
            { src: "/home/band-graduation.webp", shade: 0.2 },
          ]}
          light
        />
        <IncludedGrid />
        <HowItWorks />
        <Testimonials />
        <ThreeWays />
        <QuestionsAnswered />
        <FinalCta />
        <ImageBand
          title={
            <>
              Work with couples?{" "}
              <br className="hidden sm:inline" />
              Work with us.
            </>
          }
          subtitle={
            <>
              {/* Each sentence on its own line(s), each balanced. */}
              <span className="block text-balance">Coordinators run their clients’ events here&nbsp;free.</span>
              <span className="block text-balance">Creators earn up to 20% from the couples they&nbsp;send.</span>
            </>
          }
          ctaLabel="Coordinators"
          ctaTo="/partners"
          secondCta={{ label: "Creators", to: "/partners?type=creator" }}
          image="/home/band-flatlay.webp"
        />
      </main>
      <FooterSection />
    </>
  );
}
