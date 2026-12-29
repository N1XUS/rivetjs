import { afterAll, beforeAll, test } from "vitest";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { stories, watch, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

test("streaming text: cold burst reveals partial words, drains and can replay without idle boot", async () => {
  const page = await s.browser.newPage();
  const seen = watch(page);
  // The burst drains in 240 ms: one stalled frame on a loaded machine reveals it whole. Frames report `frameTime` while it
  // is set, so the reveal advances only when the test says so (null = real time).
  await page.addInitScript(() => {
    const w = window as unknown as { frameTime: number | null };
    const raf = window.requestAnimationFrame.bind(window);
    w.frameTime = 0;
    window.requestAnimationFrame = (callback) => raf((now) => callback(w.frameTime ?? now));
  });
  await page.goto(s.origin + "/streaming-text");
  await page.waitForLoadState("networkidle");
  assert.equal(await page.locator("[data-boot]").count(), 0);
  assert.equal(await page.locator("#initial").textContent(), "Existing 👩🏽‍💻 text");
  assert.equal(await page.locator("#initial [data-new]").count(), 0);
  await page.click("#burst");
  await page.waitForSelector("#plain[data-revealing]", { state: "attached" });
  // One more frame: the reveal has taken its start time from the held clock.
  await page.evaluate(() => void requestAnimationFrame(() => (document.documentElement.dataset.framed = "")));
  await page.waitForSelector("html[data-framed]");
  assert.equal(await page.locator("#plain").textContent(), "", "nothing is revealed while no time passes");
  await page.evaluate(() => void ((window as unknown as { frameTime: number }).frameTime += 60));
  await page.waitForFunction(() => document.getElementById("plain")!.textContent !== "");
  const partial = (await page.locator("#plain").textContent())!;
  assert.ok(partial.length < 5 && "Hello world".startsWith(partial), `60 ms reveal part of the first word: ${JSON.stringify(partial)}`);
  // The input ends mid-reveal: the pending letters still arrive.
  await page.click("#finish");
  assert.equal(await page.locator("#plain[data-revealing]").count(), 1);
  await page.evaluate(() => void ((window as unknown as { frameTime: number | null }).frameTime = null));
  await page.waitForFunction(() => document.getElementById("plain")!.textContent === "Hello world" && !document.querySelector("#formatted .markdown__caret"));
  assert.equal(await page.locator("#formatted p").textContent(), "Hello world");
  assert.equal(await page.locator("#scalar p").textContent(), "Hello world");
  assert.equal(await page.locator("#plain[data-revealing]").count(), 0);
  await page.click("#reset");
  await page.waitForFunction(() => document.getElementById("plain")!.textContent === "");
  await page.click("#burst");
  await page.waitForFunction(() => document.getElementById("plain")!.textContent === "Hello world");
  await mkdir(".artifacts/ui-components/streaming-text", { recursive: true });
  await page.screenshot({ path: ".artifacts/ui-components/streaming-text/complete.png" });
  assert.deepEqual(seen.errors, []);
  await page.close();
});

test("streaming text: reduced motion renders the complete burst immediately", async () => {
  const page = await s.browser.newPage({ reducedMotion: "reduce" });
  const seen = watch(page);
  await page.goto(s.origin + "/streaming-text");
  await page.click("#burst");
  await page.waitForFunction(() => document.getElementById("plain")!.textContent === "Hello world");
  assert.equal(await page.locator("#plain[data-revealing]").count(), 0);
  assert.equal(await page.locator("#formatted").textContent(), "Hello world");
  assert.equal(await page.locator("#plain").evaluate((root) => root.getAnimations({ subtree: true }).length), 0);
  assert.deepEqual(
    await page.locator("#formatted .markdown__caret").evaluate((el) => [getComputedStyle(el).opacity, el.getAnimations().length]),
    ["1", 0],
    "the caret stands still",
  );
  assert.deepEqual(seen.errors, []);
  await page.close();
});

test("markdown: streamed letters stay in natural flow without a height reveal", async () => {
  const page = await s.browser.newPage();
  const seen = watch(page);
  await page.goto(s.origin + "/streaming-text");
  await page.click("#burst");
  await page.waitForSelector("#formatted .markdown__character");
  const content = await page.locator("#formatted").evaluate((root) => {
    const el = root as HTMLElement;
    return { height: el.style.height, overflow: getComputedStyle(el).overflow, box: el.getBoundingClientRect().height, streaming: el.dataset.streaming };
  });
  assert.equal(content.streaming, "true");
  assert.equal(content.height, "", "a pinned height hides arriving letters behind an accordion-like reveal");
  assert.notEqual(content.overflow, "clip");
  assert.ok(content.box > 0);
  assert.deepEqual(seen.errors, []);
  await page.close();
});

test("markdown: character motion exactly matches StreamingText without an additional paragraph animation", async () => {
  const page = await s.browser.newPage();
  const seen = watch(page);
  await page.goto(s.origin + "/streaming-text");
  await page.click("#burst");
  await page.waitForSelector("#plain .streaming-text__character");
  await page.waitForSelector("#formatted .markdown__character");
  const motion = await page.evaluate(() => {
    const plain = document.querySelector("#plain .streaming-text__character")!;
    const markdown = document.querySelector("#formatted .markdown__character")!;
    const sample = (el: Element) => {
      const animation = el.getAnimations()[0];
      animation?.pause();
      if (animation) animation.currentTime = 100;
      const css = getComputedStyle(el);
      return {
        name: css.animationName,
        duration: css.animationDuration,
        easing: css.animationTimingFunction,
        fill: css.animationFillMode,
        opacity: css.opacity,
        keyframes: (animation?.effect as KeyframeEffect | null)?.getKeyframes(),
      };
    };
    const ancestors = [];
    for (let el = markdown.parentElement; el; el = el.parentElement) {
      const css = getComputedStyle(el);
      ancestors.push({ animation: css.animationName, opacity: css.opacity });
      if (el.id === "formatted") break;
    }
    return { plain: sample(plain), markdown: sample(markdown), ancestors };
  });
  assert.deepEqual(motion.markdown, motion.plain);
  assert.ok(motion.plain.keyframes?.length);
  assert.equal(
    motion.ancestors.every((node) => node.animation === "none" && node.opacity === "1"),
    true,
    JSON.stringify(motion.ancestors),
  );
  const glyph = await page.locator("#formatted .markdown__character").first().elementHandle();
  await page.click("#finish");
  await page.waitForFunction(() => document.querySelector("#formatted")?.getAttribute("data-streaming") !== "true");
  assert.equal(await glyph!.evaluate((el) => el.isConnected), true, "completion must preserve the same animated character");
  assert.equal(await glyph!.evaluate((el) => getComputedStyle(el).animationName), motion.plain.name);
  assert.deepEqual(seen.errors, []);
  await page.close();
});

test("markdown: the caret is a thin vertical line, steady while letters arrive, and blinks softly while it waits for more", async () => {
  const page = await s.browser.newPage();
  await page.goto(s.origin + "/streaming-text");
  await page.click("#burst");
  await page.waitForFunction(() => document.querySelector("#formatted[data-revealing] .markdown__caret")?.getAnimations().length === 0);
  await page.waitForFunction(() => document.querySelector("#formatted:not([data-revealing]) .markdown__caret")?.getAnimations().length === 1);
  const caret = await page.locator("#formatted .markdown__caret").evaluate((el) => {
    const box = el.getBoundingClientRect();
    const animation = el.getAnimations()[0]!;
    const duration = Number(animation.effect!.getTiming().duration);
    animation.pause();
    const opacity = (time: number) => {
      animation.currentTime = time;
      return Number(getComputedStyle(el).opacity);
    };
    return { width: box.width, height: box.height, duration, high: opacity(0), middle: opacity(duration * 0.7), low: opacity(duration * 0.8) };
  });
  assert.ok(caret.width <= 2 && caret.height >= caret.width * 5, JSON.stringify(caret));
  assert.ok(caret.duration >= 1000);
  assert.ok(caret.low < caret.middle && caret.middle < caret.high, "the blink must fade through intermediate opacity instead of switching abruptly");
  await page.click("#finish");
  await page.waitForFunction(() => !document.querySelector("#formatted .markdown__caret"));
  await page.close();
});

test("streaming text: letters of the server and letters that have arrived never fade in again", async () => {
  const page = await s.browser.newPage();
  const seen = watch(page);
  await page.goto(s.origin + "/streaming-text");
  await page.waitForLoadState("networkidle");
  // Every fade that starts, by the letter's place in its text.
  await page.evaluate(() => {
    const w = window as unknown as { fades: Record<string, number[]> };
    w.fades = { half: [], "half-markdown": [] };
    document.addEventListener("animationstart", (event) => {
      const letter = event.target as Element;
      const root = letter.closest("#half, #half-markdown");
      if (root && letter.matches(".streaming-text__character"))
        w.fades[root.id]!.push([...root.querySelectorAll(".streaming-text__character")].indexOf(letter));
    });
  });
  const first = "The first half".length;
  const fades = () => page.evaluate(() => (window as unknown as { fades: Record<string, number[]> }).fades);
  const arrived = (text: string) =>
    page.waitForFunction(
      (text) =>
        ["half", "half-markdown"].every((id) => {
          const root = document.getElementById(id)!;
          return root.textContent === text && !root.hasAttribute("data-revealing") && !root.querySelector("[data-revealing]");
        }),
      text,
    );
  // Twice: the second time the letters of the first are old ones too.
  for (const text of ["The first half and more", "The first half and more and more"]) {
    await page.click("#more");
    await arrived(text);
    await page.waitForTimeout(100);
    const expected = Array.from({ length: text.length - first }, (_, i) => first + i);
    const started = await fades();
    for (const [id, letters] of Object.entries(started)) assert.deepEqual(letters, expected, `#${id}: each new letter fades in once, no other does`);
  }
  assert.deepEqual(seen.errors, []);
  await page.close();
});
