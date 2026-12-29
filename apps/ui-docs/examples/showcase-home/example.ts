import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Showcase: Home",
  summary:
    "A home on a phone: walk into a room on the plan, dim its lamps, turn the heating, pull the blind, unlock the door, or press one scene for all of it. Devices are slow, and one loses its first request.",
  tags: ["showcase", "home-plan", "scene-button", "light-tile", "light-pad", "climate-dial", "blind-control", "door-lock", "device"],
  status: "experimental",
  frame: { height: 960 },
  show: ["src/routes/index.tsx", "src/house.ts", "src/home.ts"],
  test: [
    { viewport: [390, 844] },
    { expect: ["#summary", "3 lights on, door locked"] },
    { click: "#night" },
    { expect: ["#status", "Reading lamp"] },
    { click: "#status button" },
    { expect: ["#summary", "2 lights on, door locked"] },
    { click: "[data-home-plan-room='living']" },
    { expect: ["h1", "Living room"] },
    { press: ["#floor input", "Enter"] },
    { attr: ["#floor", "data-face", "ok"] },
    { click: "#color" },
    { click: "#pad [role='option']:nth-of-type(4)" },
    { expect: ["#pad [data-slot='light-pad-status']", "Bloom"] },
    { press: ["#pad [role='option']:nth-of-type(4)", "Escape"] },
    { click: "#blind [data-slot='blind-control-stop']:nth-of-type(3)" },
    { expect: ["#blind [data-slot='blind-control-status']", "Closed"] },
    { click: "#climate [data-slot='number-stepper-increment-button']" },
    { attr: ["#climate", "data-mode", "heat"] },
    { attr: ["#climate", "data-mode", "hold"] },
  ],
});
