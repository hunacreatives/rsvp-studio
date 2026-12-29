import FaqList from "@/components/FaqList";
import { Link, useNavigate } from "react-router-dom";
import ServiceCta from "@/components/ServiceCta";
import AnnouncementBar from "@/pages/home/components/AnnouncementBar";
import Navbar from "@/pages/home/components/Navbar";
import FooterSection from "@/pages/home/components/FooterSection";
import SeatingArt from "@/pages/home/components/SeatingArt";
import { Reveal } from "@/lib/Reveal";
import { FAQ_CATEGORIES } from "@/pages/faqs/faq-data";
import { inquiryLink } from "@/pages/enquire/prefill";
import RsvpHero from "./components/RsvpHero";
import Walkthrough from "./components/Walkthrough";
import Included from "./components/Included";
import MesaRecording from "./components/MesaRecording";
import "./rsvp.css";

/** Mesa, the next thing hosts need once the replies are in (same band as Build Your Website). */
function MesaBand() {
  return (
    <section className="py-12 sm:py-16 md:py-24" style={{ background: "#fff6dc" }}>
      <div className="container-x grid items-center gap-y-7 [grid-template-areas:'text'_'visual'_'actions'] md:grid-cols-[0.9fr_1.1fr] md:gap-x-14 md:gap-y-6 md:[grid-template-areas:'text_visual'_'actions_visual']">
        <div className="text-center [grid-area:text] md:self-end md:text-left">
          <p className="flex items-center justify-center gap-2 text-[14px] leading-small tracking-small text-[var(--slate)] md:justify-start">
            Mesa Seating Charts
            <span className="rounded-full bg-[#dcf5e4] px-1.5 py-[1px] text-[10px] font-semibold uppercase leading-[1.4] tracking-[0.06em] text-[#2f7d52]">Free</span>
          </p>
          <h2 className="mt-3 font-display text-[1.8rem] font-semibold leading-tight text-[var(--ink)] md:text-[2.2rem] text-balance">Then seat everyone with Mesa</h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-[var(--slate)] md:mx-0 text-[14px] leading-small tracking-small md:text-[15px] md:leading-body" style={{ textWrap: "pretty" }}>
            Start from your RSVPs, or paste any list, and Mesa seats every family, sponsor and barkada at the right table. Print the plan, or let guests find their table on your website.
          </p>
        </div>
        <Link to="/tools/seating-chart-maker" className="block [grid-area:visual]" aria-label="Open Mesa">
          <SeatingArt className="mx-auto block aspect-[8/7] w-full max-w-[340px] rounded-[20px] md:hidden" />
          <span className="hidden overflow-hidden rounded-[20px] border-[8px] border-[#111] bg-[#111] shadow-[0_40px_80px_-40px_rgba(0,7,39,0.45)] md:block">
            <MesaRecording />
          </span>
        </Link>
        <div className="flex justify-center gap-3 [grid-area:actions] md:self-start md:justify-start">
          <Link to="/tools/seating-chart-maker" className="btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none">
            Open Mesa
          </Link>
          <Link to="/tools/seating-chart-maker#how" className="btn btn-ghost !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none">
            <span className="sm:hidden">How it works</span>
            <span className="hidden sm:inline">See how it works</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  const faqs = (FAQ_CATEGORIES.find((c) => c.slug === "rsvp")?.items ?? []).slice(0, 5);
  if (!faqs.length) return null;
  return (
    <section className="container-x py-12 sm:py-16 md:py-24">
      <h2 className="text-center font-display text-[1.6rem] font-semibold text-[var(--ink)] md:text-[1.9rem]">Questions</h2>
      <FaqList items={faqs} className="mx-auto mt-8 max-w-2xl" />
      <p className="mt-6 text-center text-[14px] text-[var(--slate)]">
        More in the{" "}
        <Link to="/faqs#rsvp" className="text-[var(--acc-blue)]">
          FAQ
        </Link>
      </p>
    </section>
  );
}

/** Rather we handle it? A Custom website includes us following up with your guests. */
function CustomCta() {
  const navigate = useNavigate();
  return (
    <section className="container-x pb-14 sm:pb-20 md:pb-28">
      <ServiceCta
        heading="Rather we chase the replies?"
        line="With a Custom website, we follow up with your guests and send you the headcount. Custom websites from ₱8,000."
        quote={() => navigate(inquiryLink({ service: "website", design: "custom" }))}
      />
    </section>
  );
}

export default function RsvpManagement() {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main style={{ background: "var(--warm-white)" }}>
        <RsvpHero />
        <Walkthrough />
        <Included />
        <MesaBand />
        <Questions />
        <CustomCta />
      </main>
      <FooterSection />
    </>
  );
}
