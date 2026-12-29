import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Custom layout",
  summary: "The name and the power on top, a pad without arrows, and the volume as plus and minus.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#louder" }, { expect: ["#level", "35"] }, { click: "#tv [data-power]" }, { attr: ["#tv", "data-off", ""] }],
});
