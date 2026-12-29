import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BorderBeam: Any host",
  summary: "The same layer in a button, a chip and an avatar. Each one keeps its own shape.",
  tags: ["border-beam", "button", "chip", "avatar"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#upgrade .effect-beam__glow" }, { matches: "#live .effect-beam__glow" }, { matches: "#speaker .effect-beam__glow" }, { absent: "canvas" }],
});
