import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Languages",
  summary: "Words and digits of your own, spoken ones too. This television counts its volume to 30.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#tv [data-tv-volume]", "12"] },
    { attr: ["#tv input", "aria-valuetext", "12"] },
    { click: "#tv button[aria-label='Stumm']" },
    { expect: ["#tv [data-tv-volume]", "Stumm"] },
  ],
});
