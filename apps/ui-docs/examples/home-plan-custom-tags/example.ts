import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Custom Tags",
  summary: "A room with light has the number of its lamps next to its name. Press one to turn them off.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [{ expect: ["[data-home-plan-tag='living']", "2"] }, { click: "#off" }, { absent: "[data-home-plan-tag='living'] svg" }],
});
