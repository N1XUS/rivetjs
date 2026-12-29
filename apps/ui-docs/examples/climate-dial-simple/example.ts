import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Without a plan",
  summary: "No plan, no day: the ring stays a dial. The room is warmer than asked, so cool light sinks. The dot is the room.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#climate", "data-mode", "cool"] },
    { expect: ["[data-slot='climate-dial-status']", "Cooling down"] },
    { expect: ["[data-slot='climate-dial-hint']", "To 18°"] },
    { press: ["[data-slot='radial-dial-input']", "End"] },
    { attr: ["#climate", "data-mode", "heat"] },
    { expect: ["[data-slot='climate-dial-hint']", "To 26°"] },
  ],
});
