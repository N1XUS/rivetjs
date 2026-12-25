import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: One step for each question",
  summary: "The app keeps the step, so a question mark can open the tour in the middle. Your own words on the buttons.",
  tags: ["tour", "toolbar", "textarea"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#ask-send" },
    { expect: ["[data-slot=tour-title]", "Send later"] },
    { expect: ["[data-slot=tour-next]", "Got it"] },
    { click: "[data-slot=tour-back]" },
    { expect: ["[data-slot=tour-title]", "Add a photo"] },
    { click: "[data-slot=tour-close]" },
    { absent: "[data-tour]" },
    { focused: "#ask-send" },
  ],
});
