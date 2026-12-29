import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WaveTransition: Exchange",
  summary: "One button changes both cards. Each wave starts on the side where the cards meet.",
  tags: ["wave-transition", "avatar", "button"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#exchange" },
    { attr: ["#phone-maya [data-slot=wave-transition-from]", "inert", ""] },
    { attr: ["#phone-tom [data-slot=wave-transition-to]", "inert", null] },
    { expect: ["#exchange", "Send back"] },
    { expect: ["#exchange-status", "Maya and Tom have each other’s number."] },
    { attr: ["#phone-tom", "data-waving", null] },
    { click: "#exchange" },
    { attr: ["#phone-maya [data-slot=wave-transition-from]", "inert", null] },
  ],
});
