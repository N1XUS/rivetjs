import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Controlled",
  summary: "The robot that is looked at is a signal of the app: the links set it, and the switch does.",
  tags: ["rover-map"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [{ click: "#mop" }, { expect: ["#shown", "Looks at Mop"] }, { matches: ".rover-map__robots [role=radio][aria-checked=true]:nth-of-type(2)" }],
});
