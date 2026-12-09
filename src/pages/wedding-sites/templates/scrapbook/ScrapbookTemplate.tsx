import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { TemplateProps } from "../../engine/registry";
import { mutedText, resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import type { EventContent } from "../../content/types";
import { parseEventDate } from "../../content/parseEventDate";
import EntourageBlock, { hasEntourage } from "../shared/Entourage";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import { Countdown } from "../shared/Countdown";
import VenueLinks from "../shared/VenueLinks";
import RsvpForm from "../shared/RsvpForm";
import { photosOf, useReveal } from "../shared/reveal";
import { PhotoSlot, withAddSlots } from "../shared/PhotoSlot";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { deriveLocality } from "./content";
import { SB_CSS } from "./styles";
import { SB_SECTIONS } from "./sections";
import { AddItem, Field, HiddenSection, inOrder, siteEdit } from "../shared/siteEdit";
import { Clip, Flower, Piece, Print, Sheet, Stamp, Tape, Ticket, type TapeSpec, type Wash } from "./Kit";

// Scrapbook: one album page the whole way down. Everything on it is a real object, rendered in
// Blender from above under one light (see Kit.tsx): the couple's photos as prints that curl at a
// corner, held by washi tape or photo corners; a die-cut ticket for the date; a postcard with a
// perforated stamp; deckle-edged notes held by a paper clip; kraft gift tags on twine; and real
// pressed flowers from a 1924 album. The palette tints the tape, the photo corners and the ink.

function Hand({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`sb-hand ${className}`}>{children}</p>;
}

function Heading({ hand, children, left }: { hand?: string; children: ReactNode; left?: boolean }) {
  return (
    <div className={`sb-head ${left ? "sb-head--left" : ""}`} data-reveal>
      {hand ? <Hand>{hand}</Hand> : null}
      <h2>{children}</h2>
    </div>
  );
}

const dateBits = (iso: string) => {
  const d = iso ? parseEventDate(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    dots: `${pad(d.getDate())} · ${pad(d.getMonth() + 1)} · ${d.getFullYear()}`,
    long: d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
    month: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    roman: ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][d.getMonth()],
    day: d.getDate(),
    year: d.getFullYear(),
    time: iso.includes("T") ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "",
  };
};
const timeOf = (iso: string) => {
  const d = parseEventDate(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};
const namesOf = (c: EventContent) => c.hosts.map((h) => h.name.trim()).filter(Boolean);

// album prints: each held by one quiet strip of tape along the top edge
const HOLDS: { tapes?: TapeSpec[]; corners?: boolean }[] = [
  { tapes: [{ v: "a", wash: "plain", edge: "top", t: 0.5, jit: -2 }] },
  { tapes: [{ v: "c", wash: "grid", edge: "top", t: 0.5, jit: 2 }] },
  { tapes: [{ v: "d", wash: "plain", edge: "top", t: 0.5, jit: -2 }] },
  { tapes: [{ v: "b", wash: "dots", edge: "top", t: 0.5, jit: 2 }] },
  { tapes: [{ v: "a", wash: "plain", edge: "top", t: 0.5, jit: -3 }] },
  { tapes: [{ v: "c", wash: "grid", edge: "top", t: 0.5, jit: 3 }] },
];
const TILTS = [-2, 1.4, -1, 1.8, -1.4, 1];

export default function ScrapbookTemplate({ content, settings, editorPreview = false }: TemplateProps<BaseTemplateSettings>) {
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const v = settings.sectionVisibility;
  const root = useRef<HTMLDivElement | null>(null);
  // The hero is the cover of the book; the rest opens when a guest taps "Open the invitation".
  // In the builder everything is always open so every section can be edited.
  const [opened, setOpened] = useState(editorPreview);
  const bookRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (opened && !editorPreview) bookRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [opened, editorPreview]);
  const photos = photosOf(content).map((p) => p.image);
  // Each photo once: two on the cover (and the stamp), two beside the story, one on the postcard,
  // the rest in the album. A section that isn't showing takes no photos; the album gets them.
  const list = settings.heroImage ? [settings.heroImage, ...photos.filter((p) => p !== settings.heroImage)] : photos;
  const loc = content.primaryLocation;
  const storyShown = v.hostIntro && Boolean((content.story ?? "").trim() || content.keyPeople.length);
  const venueShown = v.venue && Boolean(loc.name || loc.addressLine);
  const [cover1, cover2, ...after] = list;
  const [story1, story2] = storyShown ? after : [];
  const more = storyShown ? after.slice(2) : after;
  const postcard = loc.photo ?? (venueShown ? more[0] : null) ?? null;
  const album = loc.photo || !venueShown ? more : more.slice(1);
  const names = namesOf(content);
  const d = dateBits(content.eventDate);
  const town = deriveLocality(loc);
  const wedding = !content.occasion || content.occasion === "wedding";
  const story = (content.story ?? "").split("\n\n").map((p) => p.trim()).filter(Boolean);
  // `opened` re-runs it when the book mounts, so its sections are watched from the first tap
  // (otherwise they sat hidden until the 6 s safety timer, or forever if tapped after it).
  useReveal(root, !editorPreview, [content.schedule.length, list.length, opened]);

  // The movable sections (SB_SECTIONS). In the builder each one also shows while empty, with
  // its "+ Add …" item, so it can be filled in on the page.
  const ed = siteEdit(editorPreview);
  const people = content.keyPeople;
  const stays = v.accommodations ? content.accommodations : [];
  const travel = v.travelInformation ? content.travelInformation : [];
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order);
  // album photos back to their gallery items (for Remove / Move on the page)
  const itemOf = new Map(photosOf(content).map((p) => [p.image, p.id]));
  const tilt = (i: number) => [-1.4, 1.1, -0.7, 1.6][i % 4];
  const postmark = d ? (
    <span className="sb-postmark" aria-hidden>
      <span>{(town || loc.name || "").toUpperCase().slice(0, 18)}</span>
      <b>
        {String(d.day).padStart(2, "0")} {d.roman} {d.year}
      </b>
    </span>
  ) : null;

  const blocks: Record<string, () => ReactNode> = {
    hostIntro: () =>
      story.length || people.length || ed.on ? (
        <section className="sb-page sb-story-page" {...ed.section("hostIntro")}>
          {story.length || ed.on ? (
            <div className="sb-story">
              {storyShown ? (
                <div className="sb-collage sb-collage--story">
                  <Print image={story1} editorPreview={editorPreview} tilt={-2} className="sb-story__p1" tapes={[{ v: "d", wash: "plain", edge: "top", t: 0.5, jit: -2 }]} />
                  <Print image={story2} editorPreview={editorPreview} tilt={2.2} s={0.86} className="sb-story__p2" tapes={[{ v: "c", wash: "grid", edge: "top", t: 0.5, jit: 2 }]} style={{ transitionDelay: "160ms" }} />
                </div>
              ) : null}
              <div className="sb-story__text">
                <Heading hand={wedding ? "how it began" : "a little about"} left>
                  Our story
                </Heading>
                <Sheet kind="note" tilt={0.6} className="sb-letter" data-reveal>
                  <Clip className="sb-letter__clip" />
                  {(story.length ? story : [""]).map((p, i) => (
                    <Field key={i} as="p" path={`story#${i}`} value={p} placeholder="A few lines in your own words: how it began, what the day means to you." editor={editorPreview} multiline />
                  ))}
                  {names.length ? <Hand className="sb-sign">— {names.join(" & ")}</Hand> : null}
                </Sheet>
              </div>
            </div>
          ) : null}
          {people.length || ed.on ? (
            <div className="sb-people" data-reveal>
              <Hand>standing beside us</Hand>
              <ul {...ed.list("keyPeople")}>
                {people.map((p) => (
                  <li key={p.id} {...ed.item(p.id)}>
                    {p.photo ? <PhotoSlot image={p.photo} className="sb-people__photo" /> : null}
                    <Field as="b" path="name" value={p.name} placeholder="Name" editor={editorPreview} />
                    <Field as="span" path="role" value={p.role} placeholder="Role" editor={editorPreview} />
                  </li>
                ))}
              </ul>
              <AddItem list="keyPeople" label={people.length ? "Add a person" : "Add the people standing beside you"} editor={editorPreview} style={{ marginTop: 18 }} />
            </div>
          ) : null}
        </section>
      ) : null,

    schedule: () =>
      content.schedule.length || ed.on ? (
        <section className="sb-page" {...ed.section("schedule")}>
          <Heading hand={d ? d.long : undefined}>The day</Heading>
          <div className="sb-day-wrap">
            <ol className="sb-day" {...ed.list("schedule")}>
              {content.schedule.map((s, i) => (
                <li key={s.id} {...ed.item(s.id)}>
                  <Ticket
                    tilt={tilt(i)}
                    data-reveal
                    style={{ transitionDelay: `${(i % 4) * 90}ms` }}
                    stub={
                      <>
                        <span className="sb-ticket__no">No. {String(i + 1).padStart(2, "0")}</span>
                        <b className="sb-ticket__time">{timeOf(s.startTime) || "—"}</b>
                      </>
                    }
                  >
                    <Field as="b" className="sb-day__label" path="label" value={s.label} placeholder="What’s happening" editor={editorPreview} />
                    {s.description ? <Field as="p" className="sb-day__desc" path="description" value={s.description} placeholder="" editor={editorPreview} multiline /> : null}
                    {s.location?.name ? <p className="sb-day__where">{s.location.name}</p> : null}
                  </Ticket>
                </li>
              ))}
            </ol>
          </div>
          <p className="sb-adds">
            <AddItem list="schedule" label={content.schedule.length ? "Add to the schedule" : "Add your schedule"} editor={editorPreview} />
          </p>
        </section>
      ) : null,

    venue: () =>
      loc.name || loc.addressLine || ed.on ? (
        <section className="sb-page" {...ed.section("venue")}>
          <Heading hand="where">The venue</Heading>
          <Sheet kind="card" tilt={-0.8} className="sb-postcard" data-reveal>
            {postcard || editorPreview ? (
              <div className="sb-postcard__photo">
                <PhotoSlot image={postcard} editorPreview={editorPreview} className="sb-print__img" />
              </div>
            ) : null}
            <div className="sb-postcard__back">
              <Stamp image={cover1 ?? null} label={d ? d.year : "♥"} className="sb-postcard__stamp" tilt={4} />
              {postmark}
              <Field as="p" className="sb-postcard__name" path="primaryLocation.name" value={loc.name} placeholder="Venue name" editor={editorPreview} />
              <Field as="p" className="sb-postcard__addr" path="primaryLocation.addressLine" value={loc.addressLine} placeholder="Address" editor={editorPreview} />
              <VenueLinks content={content} font={theme.bodyFont} color={theme.ink} align="left" style={{ marginTop: 14 }} />
            </div>
          </Sheet>
        </section>
      ) : null,

    stay: () =>
      stays.length || travel.length || ed.on ? (
        <section className="sb-page" {...ed.section("stay", ["accommodations", "travelInformation"])}>
          <Heading hand="getting there">Travel &amp; stay</Heading>
          <div className="sb-cards">
            <div {...ed.list("accommodations")} style={{ display: "contents" }}>
              {stays.map((a, i) => (
                <div key={a.id} {...ed.item(a.id)} className="sb-cards__cell">
                  <Sheet kind="card" tilt={tilt(i)} className="sb-index" data-reveal style={{ transitionDelay: `${(i % 3) * 90}ms` }}>
                    <TapeOver i={i} />
                    <Hand>where to stay</Hand>
                    <Field as="b" path="name" value={a.name} placeholder="Hotel name" editor={editorPreview} />
                    <Field as="p" path="addressLine" value={a.addressLine} placeholder="Address" editor={editorPreview} />
                    {a.notes ? <Field as="p" path="notes" value={a.notes} placeholder="" editor={editorPreview} multiline /> : null}
                    {a.bookingUrl ? (
                      <a href={a.bookingUrl} target="_blank" rel="noopener noreferrer" className="sb-link">
                        Book a room →
                      </a>
                    ) : null}
                  </Sheet>
                </div>
              ))}
            </div>
            <div {...ed.list("travelInformation")} style={{ display: "contents" }}>
              {travel.map((t, j) => {
                const i = stays.length + j;
                return (
                  <div key={t.id} {...ed.item(t.id)} className="sb-cards__cell">
                    <Sheet kind="card" tilt={tilt(i)} className="sb-index" data-reveal style={{ transitionDelay: `${(i % 3) * 90}ms` }}>
                      <TapeOver i={i} />
                      <Hand>getting there</Hand>
                      <Field as="b" path="title" value={t.title} placeholder="By car, by plane…" editor={editorPreview} />
                      <Field as="p" path="body" value={t.body} placeholder="How to get there" editor={editorPreview} multiline />
                    </Sheet>
                  </div>
                );
              })}
            </div>
          </div>
          {ed.on ? (
            <p className="sb-adds">
              {v.accommodations ? <AddItem list="accommodations" label="Add a place to stay" editor /> : null}
              {v.travelInformation ? <AddItem list="travelInformation" label="Add travel info" editor /> : null}
            </p>
          ) : null}
        </section>
      ) : null,

    entourage: () =>
      hasEntourage(content) || ed.on ? (
        <section className="sb-page" {...ed.section("entourage")}>
          <div className="sb-ent">
            <Sheet kind="card" tilt={0.5} className="sb-ent__sheet" data-reveal>
              <EntourageBlock content={content} ink={theme.ink} muted={theme.muted} displayFont={theme.displayFont} bodyFont={theme.bodyFont} editor={editorPreview} />
            </Sheet>
          </div>
        </section>
      ) : null,

    gallery: () =>
      album.length || editorPreview ? (
        <section className="sb-page sb-page--album" {...ed.section("gallery")}>
          <Heading hand="moments">{content.galleries.find((g) => g.title)?.title || "Our album"}</Heading>
          <div className="sb-album-wrap">            <div className={`sb-album ${album.length === 4 || album.length === 2 ? "sb-album--two" : ""}`} {...ed.list("gallery")}>
              {withAddSlots(album, editorPreview, 3).map((img, i) => {
                const hold = HOLDS[i % HOLDS.length];
                return (
                  <div key={img?.id ?? i} className="sb-album__cell" {...(img && itemOf.get(img) ? ed.item(itemOf.get(img)!) : {})}>
                    <Print
                      image={img}
                      editorPreview={editorPreview}
                      wide={Boolean(img && img.width > img.height)}
                      tilt={TILTS[i % TILTS.length]}
                      tapes={hold.tapes}
                      corners={hold.corners}
                      className="sb-album__p"
                      style={{ transitionDelay: `${(i % 3) * 100}ms` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null,

    registry: () =>
      content.registryLinks.length || hasCashGifts(content) || ed.on ? (
        <section className="sb-page" {...ed.section("registry")}>
          <Heading hand="with love">Gifts</Heading>
          <div className="sb-gifts">
            <div className="sb-tags" {...ed.list("registryLinks")}>
              {content.registryLinks.map((r, i) => (
                <a key={r.id} {...ed.item(r.id)} href={ed.on ? undefined : r.url} target="_blank" rel="noopener noreferrer" className="sb-giftag" data-reveal style={{ transitionDelay: `${(i % 4) * 90}ms` }}>
                  <Piece name="tag" lit={false} s={1.35} tilt={[-5, 4, -2, 6][i % 4]} className="sb-giftag__tag">
                    <span className="sb-giftag__txt">
                      <Field path="storeName" value={r.storeName} placeholder="Store or fund name" editor={editorPreview} />
                    </span>
                  </Piece>
                </a>
              ))}
            </div>
            <p className="sb-adds">
              <AddItem list="registryLinks" label="Add a gift link" editor={editorPreview} />
            </p>
            {hasCashGifts(content) || ed.on ? (
              <Sheet kind="card" tilt={-0.4} className="sb-cash" data-reveal>
                <CashGifts content={content} editor={editorPreview} look={{ ink: theme.ink, muted: mutedText(theme), surface: "#fbf8f2", line: `${theme.muted}55`, bodyFont: theme.bodyFont, displayFont: theme.displayFont }} />
              </Sheet>
            ) : null}
          </div>
        </section>
      ) : null,

    faqs: () =>
      faqs.length || ed.on ? (
        <section className="sb-page" {...ed.section("faqs")}>
          <Heading hand="good to know">Questions</Heading>
          <Sheet kind="card" tilt={0.4} className="sb-notebook" data-reveal>
            <div {...ed.list("faqs")}>
              {faqs.map((f) => (
                <details key={f.id} {...ed.item(f.id)} open={ed.on || undefined}>
                  <summary>
                    <Field path="question" value={f.question} placeholder="A question guests ask" editor={editorPreview} />
                    <span className="sb-faq__x" aria-hidden>
                      +
                    </span>
                  </summary>
                  <Field as="p" path="answer" value={f.answer} placeholder="The answer" editor={editorPreview} multiline />
                </details>
              ))}
            </div>
          </Sheet>
          <p className="sb-adds">
            <AddItem list="faqs" label={faqs.length ? "Add a question" : "Add your first question"} editor={editorPreview} />
          </p>
        </section>
      ) : null,
  };

  const vars = {
    "--sb-bg": theme.background,
    "--sb-ink": theme.ink,
    "--sb-muted": theme.muted,
    "--sb-text2": mutedText(theme),
    "--sb-display": theme.displayFont,
    "--sb-body": theme.bodyFont,
  } as CSSProperties;

  const shownHosts = editorPreview ? content.hosts : content.hosts.filter((h) => h.name.trim());

  return (
    <div ref={root} className={`sb ${editorPreview ? "sb--editor" : ""}`} style={vars}>
      <style>{SB_CSS}</style>

      {v.hero ? (
        <header className="sb-cover">
          <div className="sb-collage sb-collage--cover" aria-hidden={!cover1}>
            <Flower n="phlox" className="sb-cover__fl" tilt={-10} />
            <Print image={cover1} editorPreview={editorPreview} tilt={-3} eager className="sb-cover__p1 sb-drop" tapes={[{ v: "a", wash: "plain", edge: "top", t: 0.5, jit: -2 }]} />
            {cover2 || editorPreview ? (
              <Print image={cover2} editorPreview={editorPreview} wide tilt={3} s={0.95} eager className="sb-cover__p2 sb-drop" style={{ animationDelay: "0.35s" }} tapes={[{ v: "b", wash: "plain", edge: "top", t: 0.5, jit: 3 }]} />
            ) : null}
            {d ? (
              <div className="sb-cover__mail sb-drop" style={{ animationDelay: "0.6s" }}>
                <Stamp image={after[0] ?? cover1 ?? null} label={d.year} tilt={6} className="sb-cover__stamp" />
              </div>
            ) : null}
          </div>
          <div className="sb-cover__words">
            <Hand className="sb-in">{wedding ? "a little book of us" : "you’re invited"}</Hand>
            <h1 className="sb-names" aria-label={names.join(" & ")} {...ed.list("hosts")}>
              {shownHosts.length ? (
                shownHosts.map((h, i) => (
                  <span key={h.id} className="sb-names__n" style={{ animationDelay: `${0.25 + i * 0.22}s` }} {...ed.item(h.id)}>
                    {i > 0 ? <em>&amp;</em> : null}
                    <Field path="name" value={h.name.trim()} placeholder="Name" editor={editorPreview} />
                  </span>
                ))
              ) : (
                <span className="sb-names__n">Our celebration</span>
              )}
            </h1>
            <p className="sb-cover__line sb-in" style={{ animationDelay: "0.8s" }}>
              {wedding ? "are getting married" : "are celebrating"}
              {town ? ` in ${town}` : ""}
            </p>
            {d ? (
              <Ticket
                className="sb-in sb-cover__ticket"
                tilt={-1.2}
                stub={
                  <>
                    <span className="sb-ticket__no">{d.month}</span>
                    <b className="sb-ticket__day">{d.day}</b>
                    <span className="sb-ticket__no">{d.year}</span>
                  </>
                }
              >
                <span className="sb-ticket__k">Admit two · Save the date</span>
                <span className="sb-ticket__d">{d.dots}</span>
                <span className="sb-ticket__k">{[d.weekday, d.time, loc.name].filter(Boolean).join(" · ")}</span>
              </Ticket>
            ) : null}
            {content.eventDate ? (
              <div className="sb-in" style={{ animationDelay: "1.15s" }}>
                <Countdown iso={content.eventDate} live={!editorPreview} prefix="sb" />
              </div>
            ) : null}
            <button type="button" className="sb-btn sb-in" style={{ animationDelay: "1.3s" }} onClick={() => setOpened(true)} aria-expanded={opened}>
              {wedding ? "Open the invitation" : "Open the invite"}
            </button>
            {!opened ? <span className="sb-cover__hint sb-in" style={{ animationDelay: "1.5s" }} aria-hidden>turn the page</span> : null}
          </div>
        </header>
      ) : null}

      {opened || editorPreview ? (
        <div className={`sb-book ${opened && !editorPreview ? "sb-book--opening" : ""}`} ref={bookRef}>
          {inOrder(SB_SECTIONS.map((x) => x.key), settings.sectionOrder).map((k) => {
            const def = SB_SECTIONS.find((x) => x.key === k)!;
            const vis = def.vis ?? [k];
            const on = vis.some((x) => v[x] !== false);
            return <Fragment key={k}>{on ? blocks[k]() : <HiddenSection k={k} vis={vis} label={def.label} editor={editorPreview} />}</Fragment>;
          })}

          {v.rsvp ? (
            <section id="rsvp" className="sb-page">
          <div className="sb-rsvp" data-reveal>
            <Flower n="phlox" className="sb-rsvp__fl" tilt={14} />
            <Sheet kind="note" tilt={-0.6} className="sb-rsvp__card">
              <Clip className="sb-rsvp__clip" tilt={3} />
              <Hand>kindly reply</Hand>
              <h2 className="sb-rsvp__h">Will you be there?</h2>
              <RsvpForm
                content={content}
                editorPreview={editorPreview}
                skin={{
                  font: theme.bodyFont,
                  ink: theme.ink,
                  muted: mutedText(theme),
                  field: { className: "sb-field" },
                  button: { className: "sb-btn sb-btn--block" },
                  choice: (on) => ({ className: `sb-field sb-choice ${on ? "is-on" : ""}` }),
                  success: { style: { textAlign: "center" } },
                }}
              />
            </Sheet>
          </div>
            </section>
          ) : null}

          {credit.show ? (
            <footer className="sb-foot">
              <Hand>with love,</Hand>
              <p className="sb-foot__names">{names.join(" & ")}</p>
              <p className="sb-foot__credit">
                <CreditLine linkStyle={{ color: "inherit", fontWeight: 600 }} />
              </p>
            </footer>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** One quiet strip of washi tape laid across the top of an index card. */
function TapeOver({ i }: { i: number }) {
  const washes: Wash[] = ["plain", "grid", "plain", "dots"];
  return <Tape v="c" wash={washes[i % washes.length]} edge="top" t={0.5} jit={i % 2 ? 2 : -2} cover={0.5} />;
}
