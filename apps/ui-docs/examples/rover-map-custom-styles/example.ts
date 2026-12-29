import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Custom Styles",
  summary: "A warm home, square buttons and names without a plate, by classes and colors.",
  tags: ["rover-map"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [{ matches: "#rover .rounded-lg" }, { click: "[data-home-map-part='hall']" }, { attr: ["[data-home-map-part='hall']", "aria-pressed", "true"] }],
});
