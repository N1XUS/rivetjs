import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: The server says no",
  summary: "The deletion is sent when the time is over. The first row cannot be deleted: it comes back and says why.",
  tags: ["undo-bar"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Remove card ending in 4242']" },
    { attr: ["#c4242", "data-state", "failed"] },
    { expect: ["#c4242 [role='status']", "It pays for your subscription"] },
    { click: "[aria-label='Remove card ending in 0119']" },
    { absent: "#c0119" },
  ],
});
