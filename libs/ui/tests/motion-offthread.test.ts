// Component CSS stays off the main thread where it can, and mirrors with `dir="rtl"` after a production build.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "vitest";

const read = (dir: string) =>
  readdirSync(new URL(dir, import.meta.url))
    .filter((f) => f.endsWith(".css"))
    .map((f) => [f, readFileSync(new URL(dir + f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")] as const);

test("overlay keyframes hold no filter: a blur step, also at radius 0, keeps the animation on the main thread", () => {
  let own = 0;
  for (const [file, css] of read("../styles/out/")) {
    for (const [body] of css.matchAll(/@keyframes ui-(?:enter|exit) \{[\s\S]*?\n\}/g)) {
      own++;
      assert.doesNotMatch(body, /filter/, file);
    }
    if (file !== "base.css") assert.doesNotMatch(css, /animation(-name)?:[^;]*[\s:](enter|exit)[\s;,]/, `${file} uses the tw-animate-css keyframes`);
  }
  assert.ok(own >= 20, `${own} own keyframes`);
});

test("right-to-left rules use the rtl variant: builds lower a bare :dir(rtl) to a list of languages, which ignores the dir attribute", () => {
  for (const [file, css] of read("../styles/components/")) {
    assert.doesNotMatch(
      css.replaceAll(':where(:dir(rtl), [dir="rtl"], [dir="rtl"] *:not([dir="rtl"] [dir="ltr"], [dir="rtl"] [dir="ltr"] *))', ""),
      /:dir\(/,
      `${file}: write \`@variant rtl { … }\``,
    );
  }
});
