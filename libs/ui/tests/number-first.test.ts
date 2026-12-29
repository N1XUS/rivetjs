// "12 to 17" or "3 files deleted" in a right-to-left page: without a direction of its own the number goes to the wrong end ("files
// deleted 3"). Every text of these components that can begin with a number brings it along: `dir="auto"` where it changes with motion
// (the moving copy asks the element; OrderTracker: `order-tracker.server.test.tsx`), `unicode-bidi: plaintext` elsewhere.
import { test } from "vitest";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";

const source = async (name: string): Promise<string> => {
  const folder = new URL(`../src/components/${name}/`, import.meta.url);
  const files = (await readdir(folder)).filter((file) => file.endsWith(".tsx"));
  return (await Promise.all(files.map((file) => readFile(new URL(file, folder), "utf8")))).join("\n");
};
const sheet = (name: string) => readFile(new URL(`../styles/components/${name}.css`, import.meta.url), "utf8");
const block = (css: string, selector: string): string => {
  const start = `\n${css}`.indexOf(`\n${selector} {`);
  assert.ok(start >= 0, selector);
  return css.slice(start, css.indexOf("\n}", start));
};

test("texts that change with motion have a direction of their own and keep their side", async () => {
  for (const [name, slots] of Object.entries({
    "delivery-picker": ["goalText", "chosen"],
    "promo-code": ["note"],
    "undo-bar": ["label"],
  })) {
    const code = await source(name);
    for (const slot of slots) assert.match(code, new RegExp(`dir="auto"[^>]*SLOTS\\.${slot}\\b`), `${name} ${slot}`);
  }
  assert.match(block(await sheet("order-tracker"), ".order-tracker__title,\n.order-tracker__detail"), /text-align: match-parent/);
  assert.match(block(await sheet("delivery-picker"), ".delivery-picker__goal-text"), /text-align: match-parent/);
  assert.match(block(await sheet("promo-code"), ".promo-code__note"), /text-align: match-parent/);
});

test("the other texts are laid out in their own direction", async () => {
  const order = await sheet("order-tracker");
  for (const name of ["label", "time", "text"]) assert.match(block(order, `.order-tracker__${name}`), /unicode-bidi: plaintext/, name);
  assert.match(block(order, ".order-tracker__marks"), /unicode-bidi: plaintext/);
  assert.match(block(await sheet("delivery-picker"), ".delivery-picker__name,\n.delivery-picker__detail"), /unicode-bidi: plaintext/);
});

test("the colour of a problem comes with the new words, the old ones leave in their own", async () => {
  // Third value = delay: the old letters need about that long to go.
  assert.match(
    block(await sheet("order-tracker"), ".order-tracker__title,\n.order-tracker__detail"),
    /transition: color var\(--motion-state-duration\) var\(--motion-state-ease\) var\(--motion-state-duration\);/,
  );
});
