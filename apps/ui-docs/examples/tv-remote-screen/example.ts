import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: With the screen",
  summary: "Swipe on the pad: a picture leans before it moves on. A tap opens it, Back returns it to its place.",
  tags: ["tv-remote", "remote", "television", "gesture"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx", "src/films.ts"],
  test: [
    { attr: ["#remote [data-tv-item]:nth-child(2)", "data-focused", ""] },
    { swipe: ["#remote [data-tv-pad]", 70, 0, { hold: 60 }] },
    { attr: ["#remote [data-tv-item]:nth-child(2)", "data-focused", null] },
    { press: ["#remote [data-tv-pad]", "ArrowDown"] },
    { matches: "#remote .tv-remote__shelf:nth-child(2) [data-focused]" },
    { press: ["#remote [data-tv-pad]", "Enter"] },
    { attr: ["#remote [data-tv-shelves]", "data-open", ""] },
    { click: "#remote button[aria-label='Back']" },
    { attr: ["#remote [data-tv-shelves]", "data-open", null] },
    { press: ["#remote input", "ArrowUp"] },
    { expect: ["#remote [data-tv-volume]", "35"] },
    { click: "#remote [data-power]" },
    { attr: ["#remote [data-power]", "data-state", "asked"] },
    { attr: ["#remote", "data-off", ""] },
  ],
});
