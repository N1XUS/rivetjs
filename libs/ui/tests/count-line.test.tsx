// `CountLine`: a count that runs keeps its element and rolls, other words change as a whole; the text is right afterwards either way.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { CountLine } = await import("../src/utils/count-line.tsx");
const flush = (ms = 20) => new Promise((done) => setTimeout(done, ms));

test("count-line: a new count and new words end as the text that was given", async () => {
  const words = signal("8,730 of 12,480");
  const r = render(() => <CountLine class="line" words={words()} />);
  const line = r.container.querySelector(".line")!;
  assert.equal(line.textContent, "8,730 of 12,480");
  for (const next of ["9,102 of 12,480", "10,002 of 12,480", "Imported 12,480 rows", ""]) {
    words.set(next);
    await flush();
    assert.equal(line.getAttribute("data-words"), next);
    assert.ok(r.container.querySelector(".line") === line);
  }
  await flush(800);
  assert.equal(line.textContent, "");
  r.unmount();
});
