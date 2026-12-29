import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: Custom layout",
  summary: "Your own title with a link, the courier between the road and the notes, and a photo in the note it belongs to.",
  tags: ["order-tracker", "avatar", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#courier", "Jonas brings it before 3:55 PM"] },
    { click: "#deliver" },
    { expect: ["[data-order-note]:first-child", "Left by the blue planter"] },
    { matches: "[data-order-note]:first-child img" },
    { expect: ["#courier", "Jonas was here"] },
  ],
});
