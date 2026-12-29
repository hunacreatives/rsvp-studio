/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
      extend: {
        // apple.com type standard (see CLAUDE.md, "Typography"). The studio's own pages only:
        // the guests' invitation designs keep their own spacing (index.css, [data-invite]).
        lineHeight: {
          // Tailwind's defaults, moved onto Apple's scale so existing classes follow it
          relaxed: "1.47059", // body copy (Apple 17px/25px)
          normal: "1.47059",
          snug: "1.381", // subheads (Apple 21px)
          // named steps, for new work
          body: "1.47059", // 15–19px paragraphs
          small: "1.42859", // 13–14px text
          caption: "1.33337", // 12px and under: menus, labels, fine print
          headline: "1.125", // 28–40px headings
          display: "1.07", // 48px and up
        },
        letterSpacing: {
          body: "-0.022em", // 17px and up
          small: "-0.016em", // 14px
          caption: "-0.01em", // 12px
        },
      },
    },
    plugins: [],
  }
