import { useNavigate } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";
import CenterCarousel from "@/components/CenterCarousel";

const GALLERY = [
  { img: "/services/monogram/mono-am.webp", name: "C & M", kind: "Duo" },
  { img: "/services/monogram/crest-dd-rose.webp", name: "D D", kind: "Crest" },
  { img: "/services/monogram/crest-mn-citrus.webp", name: "M N", kind: "Crest" },
  { img: "/services/monogram/crest-jl.webp", name: "J L", kind: "Crest" },
  { img: "/services/monogram/mono-u.webp", name: "U", kind: "Signature" },
  { img: "/services/monogram/crest-pk-offset.webp", name: "P K", kind: "Crest" },
  { img: "/services/monogram/crest-b.webp", name: "B", kind: "Crest" },
].map((g) => ({ img: g.img, title: g.name, subtitle: g.kind, alt: `${g.name} monogram` }));

export default function BroughtToLife() {
  const navigate = useNavigate();
  return (
    <section className="overflow-hidden pt-3 pb-10 md:pt-5 md:pb-14" style={{ background: "var(--warm-white)" }}>
      <div className="container-x">
        <Reveal as="h2" className="h-section text-center text-[var(--ink)]" style={{ fontSize: "clamp(1.625rem, 3vw, 2.25rem)" }}>
          Monograms, brought to life.
        </Reveal>

        <div className="mt-10 md:mt-14">
          <CenterCarousel items={GALLERY} label="Monogram gallery" />
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={() => navigate("/portfolio#monogram")}
            className="text-link inline-flex min-h-11 items-center px-4 text-lg font-medium"
          >
            See More ›
          </button>
        </div>
      </div>
    </section>
  );
}
