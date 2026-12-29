# RSVP Studio

## Design standard: apple.com

The studio's own pages (marketing site, account, studio console, builder UI, tools) follow
apple.com's type and UI conventions. **Guests' invitation designs do not**: every design renders
inside `[data-invite]` (`src/pages/wedding-sites/engine/lazyTemplate.tsx`), which resets to its own
spacing in `src/index.css`. Never change spacing under `src/pages/wedding-sites/templates/`,
`spec/`, or the guest pages marked `data-invite` to meet this standard.

### Typography

Apple's scale, already wired in (`tailwind.config.ts`, `src/index.css` body):

| Text | Size | Line height | Tailwind | Tracking |
|---|---|---|---|---|
| Display | 48px+ | 1.07 | `leading-display` | tight (headings set their own) |
| Headline | 28–40px | 1.125 | `leading-headline` | tight |
| Subhead | ~21px | 1.381 | `leading-snug` | |
| Body | 15–19px | 1.47059 | `leading-body` / `leading-relaxed` | `tracking-body` (-0.022em) at 17px+ |
| Small | 13–14px | 1.42859 | `leading-small` | `tracking-small` (-0.016em) |
| Caption, menu | 12px | 1.33337 | `leading-caption` | `tracking-caption` (-0.01em) |

- Heading sizes: page titles (h1) `clamp(2.125rem, 4.5vw, 3.25rem)`, which is 52px on desktop
  and 34px on phones. Section headings (h2, the `.h-section` class) `clamp(1.875rem, 4vw, 3rem)`,
  which is 48px and 30px. Use these instead of new one-off heading sizes.
- Body default is 1.47059 line height and -0.014em tracking. Don't add looser paragraph spacing
  (no `leading-[1.6]`, `lineHeight: 1.7` and so on). Use the tokens above.
- Weights: Regular (400) for body, menu links, dropdown links and buttons. Light (300) is fine for
  quiet copy on dark panels. No Semibold on menu or button text.
- Text is sentence case. Spaced-out capitals are only for tiny badges like the green "Free" pill.

### UI conventions

- Buttons: compact sentence-case pills, 14px Regular, about 9px × 20px padding, no drop shadow.
  The menu's button is 12.5px.
- Text links: always accent blue, never black, with a thin underline on hover only (the `text-link`
  class in `src/index.css`). Not menus, the footer, buttons or cards. Links on the FAQs page and in the FAQ sections of other
  pages (`FaqList` and the "More in the FAQ" line) are blue with no underline.
- "Free" tag: the mint green pill (`bg-[#dcf5e4] text-[#2f7d52]`, 10px uppercase). "New" stays the yellow pill
  (`bg-[#fff1cc] text-[#8a6a10]`). In the menus, `pillTone` in Navbar.tsx picks the colour from the label.
- Hover motion: subtle only, for example a panel scale of about 1.006 with a soft shadow on a
  0.7s ease. Mouse devices only (`[@media(hover:hover)]`), off for reduced motion.
- Home page sections are apple.com-style tiles: below the hero, each section is a full-width tile
  (`#f9f9f1`, a darker shade of the warm white, or a photo band) with a 12px white gap between tiles (`main` is
  `flex flex-col gap-3` and sets `--tile-bg`). Tile padding is `py-10 md:py-14` (40px phone, 56px desktop), the same top and bottom. Sections take their background from
  `var(--tile-bg, var(--warm-white))`, so on other pages they stay warm white.
- Every change is checked on phone and desktop.
