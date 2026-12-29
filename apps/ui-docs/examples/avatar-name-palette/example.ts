import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Avatar: Own Palette",
  summary: "The same five people twice: every hue, then only the blue to violet of a brand.",
  tags: ["avatar"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: [".avatar__fallback", "IH"] }, { matches: ".avatar__fallback--named" }],
});
