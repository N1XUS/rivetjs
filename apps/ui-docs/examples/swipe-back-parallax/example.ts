import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeBack: Inner parallax",
  summary: "The picture trails behind its page, the title runs ahead, and the row it came from lights up below.",
  tags: ["swipe-back", "avatar", "button", "chip"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [
    { click: "#dune" },
    { attr: ["#places", "data-open", ""] },
    { attr: ["#places", "data-swiping", null] },
    { swipe: ["#places [data-slot='swipe-back-page'] img", 60, 0] },
    { attr: ["#places", "data-swiping", null] },
    { attr: ["#places", "data-open", ""] },
    { swipe: ["#places [data-slot='swipe-back-page'] img", 260, 0] },
    { attr: ["#places", "data-open", null] },
    { attr: ["#places", "data-swiping", null] },
    { press: ["#pine", "Enter"] },
    { focused: "[aria-label='Back to all walks']" },
    { press: ["[aria-label='Back to all walks']", "Enter"] },
    { focused: "#pine" },
  ],
});
