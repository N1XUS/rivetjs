import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Your own status",
  summary: "`status` from your state, in any order and at any moment: a change half way goes on from there.",
  tags: ["morph-button", "segment"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#publish button" },
    { attr: ["#publish", "data-status", "pending"] },
    { click: "[role=radio]:nth-of-type(3)" },
    { attr: ["#publish", "data-status", "failed"] },
    { expect: ["#publish [data-slot='morph-button-error']", "Two pages have no title yet."] },
    { click: "[role=radio]:nth-of-type(4)" },
    { attr: ["#publish", "data-status", "done"] },
    { click: "[role=radio]:nth-of-type(1)" },
    { attr: ["#publish", "data-status", "idle"] },
    { attr: ["#publish", "data-moving", null] },
  ],
});
