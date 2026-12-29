import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: From a Stream",
  summary: "Bytes of a running command, as they come from a server. Colour codes become colours of the theme, and a line of progress is written over.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 400, auto: true },
  show: ["src/routes/index.tsx", "src/stream.ts"],
  test: [{ click: "#install" }, { matches: "#stream[data-status=running]" }, { matches: "#stream[data-status=passed]" }],
});
