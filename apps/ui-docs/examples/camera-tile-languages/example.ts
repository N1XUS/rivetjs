import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: Languages",
  summary: "Days and times follow the locale, every other word is yours. Time runs from left to right in every language.",
  tags: ["camera-tile", "i18n", "rtl"],
  status: "experimental",
  frame: { height: 960 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#gate-uk", "Учора 15:10"] },
    { press: ["#gate-uk input", "PageDown"] },
    { expect: ["#gate-uk [data-camera-caption]", "Кіт на стежці"] },
    { click: "#gate-he [data-camera-cover]" },
    { attr: ["#gate-he", "data-covered", "true"] },
  ],
});
