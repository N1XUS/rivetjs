import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Not on phones",
  summary: "Hints that only help on a large screen: below 768 px the panel and its button are left out.",
  tags: ["aside", "layout", "phone"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#anp", "data-phone", "hidden"] }, { click: "#anp-trigger" }, { matches: "[data-slot=app-layout]:not([data-aside])" }],
});
