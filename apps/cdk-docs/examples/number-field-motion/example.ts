import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "NumberField motion",
  summary: "Digits roll on a step, a held button counts faster and faster, a step without room nudges, and the label can be pulled.",
  tags: ["number-field", "css", "animation"],
  status: "experimental",
  frame: { height: "sm" },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [
    { click: "#width-field button[slot=increment]" },
    { attr: ["#width-field input[name=width]", "value", "101"] },
    { longpress: ["#width-field button[slot=increment]", 900] },
    { matches: '#width-field input[name=width]:not([value="101"])' },
  ],
});
