import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "NumberField: Hold to Count",
  summary: "A long range: a held button counts faster and faster, with the number above the finger on touch.",
  tags: ["number-field"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=number-field-increment-button]" },
    { attr: ["#budget input[name=budget]", "value", "401"] },
    { longpress: ["[data-slot=number-field-increment-button]", 1500] },
    { attr: ["#many", "data-many", "true"] },
  ],
});
