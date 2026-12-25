import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeBack: Usage",
  summary: "A list and a page over it. Swipe from the left half to go back, or press the button.",
  tags: ["swipe-back"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#notes >> text=Balcony" },
    { attr: ["#notes", "data-open", ""] },
    { focused: "#notes [data-slot='swipe-back-button']" },
    { attr: ["#notes", "data-swiping", null] },
    { swipe: ["#notes h2", 240, 0] },
    { attr: ["#notes", "data-open", null] },
    { attr: ["#notes", "data-swiping", null] },
    { press: ["#notes >> text=Balcony", "Enter"] },
    { attr: ["#notes", "data-open", ""] },
    { press: ["#notes [data-slot='swipe-back-button']", "Enter"] },
    { attr: ["#notes", "data-open", null] },
    { focused: "#balcony" },
  ],
});
