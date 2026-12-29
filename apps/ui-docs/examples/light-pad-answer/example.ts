import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: A lamp that is slow",
  summary: "The dot is pale until the lamp has done it. Pull the plug: the pad goes back to what is true and offers another try.",
  tags: ["light-pad", "device"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#lamp [role='option']:nth-of-type(3)" },
    { attr: ["#lamp", "data-face", "asked"] },
    { attr: ["#lamp", "data-face", "ok"] },
    { click: "label:has(#plug)" },
    { click: "#lamp [role='option']:nth-of-type(1)" },
    { attr: ["#lamp", "data-face", "unanswered"] },
    { expect: ["#lamp [data-slot='light-pad-status']", "Didn’t answer"] },
    { click: "label:has(#plug)" },
    { click: "#lamp [data-slot='light-pad-retry']" },
    { attr: ["#lamp", "data-face", "ok"] },
    { expect: ["#lamp [data-slot='light-pad-status']", "Candle"] },
  ],
});
