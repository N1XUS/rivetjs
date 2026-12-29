import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Wi-Fi strength",
  summary: "Rings on the floor, a router that stands on the counter, a label that stays with it. Press the router.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/wifi.ts", "src/routes/index.tsx", "src/house.ts"],
  test: [
    { expect: ["[data-slot='home-plan-pin']", "Wi-Fi 640 Mbps"] },
    { press: ["[data-home-plan-thing]", "Enter"] },
    { attr: ["[data-home-plan-thing]", "aria-label", "Wi-Fi off"] },
    { expect: ["[data-slot='home-plan-pin']", "Wi-Fi off"] },
  ],
});
