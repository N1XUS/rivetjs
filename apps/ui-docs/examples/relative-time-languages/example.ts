import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RelativeTime: Languages and lengths",
  summary: "The same moment in four languages, long, short and narrow.",
  tags: ["relative-time"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["td[lang=en-US]", "5 hours ago"] }, { expect: ["td[lang=uk]", "5 годин тому"] }, { absent: "time[tabindex]" }],
});
