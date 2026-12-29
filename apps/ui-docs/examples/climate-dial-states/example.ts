import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: States",
  summary: "Heating, cooling, asked but not set yet, and no answer.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 1000, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#cold", "data-mode", "heat"] },
    { attr: ["#warm", "data-mode", "cool"] },
    { attr: ["#asked", "data-face", "asked"] },
    { expect: ["#lost [data-slot='climate-dial-status']", "No answer"] },
  ],
});
