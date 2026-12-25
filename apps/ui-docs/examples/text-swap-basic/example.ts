import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TextSwap: Usage",
  summary: "The four ready transitions on the same words. Press while a text still moves: it goes on from there.",
  tags: ["text-swap", "button"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#letters", "Looking for a table"] },
    { click: ".button" },
    { matches: "#roll [data-text-stage][aria-hidden=true]" },
    { expect: ["#roll", "Two seats by the window"] },
    { click: ".button" },
    { click: ".button" },
    { absent: "[data-text-stage]" },
    { expect: ["#blur", "Looking for a table"] },
    { expect: ["#pop", "Looking for a table"] },
  ],
});
