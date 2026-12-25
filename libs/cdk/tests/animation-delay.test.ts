// Safari does not begin an animation that has a `delay` while script is busy: the first picture is the final one, then it jumps back. What
// waits, waits inside its own keyframes (`animateAfter` of `../gestures`). Watched here in the source, because Chromium shows no fault.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const CDK = join(import.meta.dirname, "..");
const MODULES =
  "delivery-picker gestures morph-button order-tracker price-range promo-code radial-dial story-viewer text-transition ticket-stub tour typing-presence undo-bar zoom-tile".split(
    " ",
  );

/** The options of every call of `animate` and of a local `play`, with the brackets counted. */
const animations = (code: string): string[] =>
  [...code.matchAll(/(?:\banimate|\bplay)(?:\?\.)?\(/g)].map(({ 0: head, index }) => {
    let end = index + head.length;
    for (let depth = 1; depth && end < code.length; end++) {
      if (code[end] === "(") depth++;
      else if (code[end] === ")") depth--;
    }
    return code.slice(index, end);
  });

it.each(MODULES)("%s starts every animation at once", (name) => {
  for (const file of readdirSync(join(CDK, name)).filter((each) => each.endsWith(".ts")))
    for (const call of animations(readFileSync(join(CDK, name, file), "utf8"))) expect(call, file).not.toMatch(/\bdelay\b\s*[:,}]/);
});
