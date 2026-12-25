import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: On the plan",
  summary: "Press a lamp in the room, then give it a light. The room is lit by what the pad says.",
  tags: ["light-pad", "home-plan"],
  status: "experimental",
  frame: { height: 860 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { expect: ["#pad [data-slot='light-pad-label']", "Floor lamp"] },
    { click: "[data-home-plan-device='ceiling']" },
    { expect: ["#pad [data-slot='light-pad-label']", "Ceiling"] },
    { click: "#pad [role='option']:nth-of-type(4)" },
    { expect: ["#pad [data-slot='light-pad-status']", "Daylight"] },
  ],
});
