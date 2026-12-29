import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: What the Lamp Can Do",
  summary: "A bulb from 2700 to 5000 K. Its light is sent once, when the finger is up. The switch on the wall turns the pad off.",
  tags: ["light-pad"],
  status: "experimental",
  frame: { height: 700 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "label:has(#wall)" },
    { attr: ["#bulb [role='radio']:nth-of-type(1)", "disabled", ""] },
    { click: "label:has(#wall)" },
    { click: "#bulb [role='option']:nth-of-type(2)" },
    { expect: ["#sent", "4000 K at 60%"] },
  ],
});
