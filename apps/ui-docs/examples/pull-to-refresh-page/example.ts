import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PullToRefresh: Whole page, own indicator",
  summary: "The page is the scroll container. A sun comes up with the pull and turns while the weather loads.",
  tags: ["pull-to-refresh", "animated-number", "card"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#weather-now", 0, 150] },
    { attr: ["#weather", "data-refreshing", ""] },
    { expect: ["#weather-time", "Updated just now"] },
    { attr: ["#weather", "data-refreshing", null] },
    { press: ["#weather > button", "Enter"] },
    { attr: ["#weather", "data-refreshing", ""] },
    { attr: ["#weather", "data-refreshing", null] },
  ],
});
