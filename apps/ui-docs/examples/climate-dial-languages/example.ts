import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Languages",
  summary: "German words, a comma in the numbers and the hours as Germans write them.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='climate-dial-status']", "Heizt"] },
    { expect: ["[data-slot='climate-dial-room']", "Raum 19,5°"] },
    { expect: ["[data-slot='climate-dial-hint']", "Noch 35 Minuten"] },
  ],
});
