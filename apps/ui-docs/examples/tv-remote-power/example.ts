import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Power without an answer",
  summary: "The button is pale while the television was only asked. If it does not answer, the button says so and asks again.",
  tags: ["tv-remote", "error", "async"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#kitchen-tv [data-power]" },
    { attr: ["#kitchen-tv [data-power]", "data-state", "asked"] },
    { attr: ["#kitchen-tv [data-power]", "data-state", "unanswered"] },
    { expect: ["#kitchen-tv [role='status']", "No answer"] },
    { click: "#kitchen-tv [data-power]" },
    { attr: ["#kitchen-tv [data-power]", "data-state", "on"] },
    { attr: ["#kitchen-tv", "data-off", null] },
  ],
});
