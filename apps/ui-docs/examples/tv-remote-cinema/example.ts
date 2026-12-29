import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Film night",
  summary: "A film starts and the lamp goes down, by the rule below. Back brings the light back.",
  tags: ["tv-remote", "light-tile", "rule-sentence"],
  status: "experimental",
  frame: { height: 820 },
  show: ["src/routes/index.tsx", "src/films.ts"],
  test: [
    { expect: ["#lamp", "70"] },
    { press: ["#cinema [data-tv-pad]", "Enter"] },
    { expect: ["#lamp", "10"] },
    { press: ["#cinema [data-tv-pad]", "Escape"] },
    { expect: ["#lamp", "70"] },
    { click: "#dim [data-rule-slot='level']" },
    { click: "#dim [data-rule-option]:nth-child(1)" },
    { press: ["#cinema [data-tv-pad]", "Enter"] },
    { expect: ["#lamp", "Off"] },
  ],
});
