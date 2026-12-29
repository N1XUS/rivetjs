// Pictures of one change at exact moments, light and dark. See ../references/recipes.md "Film".
// Timers and frames run on Playwright's clock, CSS and browser animations are paused and set to the same moment.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    stage: { type: "string", default: "body" },
    do: { type: "string" },
    before: { type: "string" },
    turn: { type: "string" },
    at: { type: "string", default: "0,50,100,150,200,300,450,700" },
    out: { type: "string", default: "film.png" },
    theme: { type: "string", default: "both" },
    width: { type: "string", default: "390" },
    height: { type: "string", default: "844" },
    wait: { type: "string", default: "800" },
    settle: { type: "string", default: "1500" },
    reduced: { type: "boolean", default: false },
  },
});
const [target] = positionals;
if (!target || !values.do) {
  console.error('usage: film.mjs <url or file> --stage <selector> --do "click:<selector>" [--turn "120:<action>"] [--out strip.png]');
  process.exit(2);
}
const url = existsSync(target) ? pathToFileURL(resolve(target)).href : target;
const moments = values.at.split(",").map(Number);
const themes = values.theme === "both" ? ["light", "dark"] : [values.theme];

/** In the page: every animation is held as soon as it exists and later set to "now minus its start". */
function hold() {
  const seen = new Map();
  const errors = (window.__errors = []);
  const frame = window.requestAnimationFrame;
  window.requestAnimationFrame = (callback) =>
    frame((time) => {
      try {
        callback(time);
      } catch (error) {
        errors.push(String(error?.stack ?? error).slice(0, 400));
      }
    });
  window.__film = (now) => {
    for (const animation of document.getAnimations()) {
      if (animation.timeline !== document.timeline) continue;
      if (!seen.has(animation)) {
        animation.pause();
        seen.set(animation, now);
      }
      const end = animation.effect?.getComputedTiming().endTime ?? 0;
      const at = now - seen.get(animation);
      if (Number.isFinite(end) && at >= end) animation.finish();
      else animation.currentTime = at;
    }
  };
}

async function act(page, action) {
  const [kind, ...rest] = action.split(":");
  const text = rest.join(":");
  if (kind === "js") return page.evaluate(text);
  if (kind === "key") return page.keyboard.press(text);
  if (kind === "click" || kind === "drag") {
    const split = kind === "drag" ? text.lastIndexOf(":") : text.length;
    const box = await page.locator(text.slice(0, split)).first().boundingBox();
    if (!box) throw new Error(`nothing to press: ${text.slice(0, split)}`);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    if (kind === "drag") {
      const [dx, dy] = text.slice(split + 1).split(",").map(Number);
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(x + (dx * i) / 10, y + (dy * i) / 10);
        await page.clock.runFor(16);
      }
    }
    return page.mouse.up();
  }
  throw new Error(`unknown action: ${action}`);
}

// The full browser: the small headless shell sometimes paints a half transparent row yellow.
const browser = await chromium.launch({ channel: "chromium" }).catch(() => chromium.launch());
let failed = false;
async function film(theme) {
  const page = await browser.newPage({
    viewport: { width: Number(values.width), height: Number(values.height) },
    colorScheme: theme,
    reducedMotion: values.reduced ? "reduce" : "no-preference",
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error.stack ?? error).slice(0, 400)));
  await page.clock.install();
  await page.addInitScript(hold);
  await page.goto(url);
  // Docs frames keep their own theme and do not follow the system.
  await page.evaluate((name) => {
    document.documentElement.classList.toggle("dark", name === "dark");
    document.documentElement.dataset.theme = name;
  }, theme);
  await page.waitForTimeout(Number(values.wait));
  const stage = page.locator(values.stage).first();
  await stage.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(200);
  if (values.before) {
    // Several, one after the other: "click:.a ;; click:.a" loads the code of a cold page and is back at the start.
    for (const step of values.before.split(" ;; ")) {
      await act(page, step);
      await page.waitForTimeout(Number(values.settle));
    }
  }
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100);
  await page.evaluate(() => document.getAnimations().forEach((a) => Number.isFinite(a.effect?.getComputedTiming().endTime) && a.finish()));
  await act(page, values.do);
  await page.evaluate(() => window.__film(0));
  const turn = values.turn && { at: parseInt(values.turn, 10), action: values.turn.slice(values.turn.indexOf(":") + 1) };
  const shots = [];
  let now = 0;
  const box = await stage.boundingBox();
  for (const moment of moments) {
    while (now < moment) {
      const step = Math.min(10, moment - now);
      await page.clock.runFor(step);
      now += step;
      if (turn && now >= turn.at && !turn.done) {
        turn.done = true;
        await act(page, turn.action);
      }
      await page.evaluate((time) => window.__film(time), now);
    }
    const clip = { x: Math.max(0, box.x), y: Math.max(0, box.y), width: box.width, height: Math.min(box.height, Number(values.height)) };
    shots.push((await page.screenshot({ clip })).toString("base64"));
  }
  await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
  await page.clock.resume();
  await page.waitForTimeout(1000);
  const frames = await page.evaluate(
    () =>
      new Promise((done) => {
        let count = 0;
        const real = window.requestAnimationFrame;
        window.requestAnimationFrame = (callback) =>
          real((time) => {
            count++;
            callback(time);
          });
        setTimeout(() => done(count), 1000);
      }),
  );
  errors.push(...(await page.evaluate(() => window.__errors)));
  if (errors.length) failed = true;
  console.log(`${theme}: ${frames} frames in the second after the end, ${errors.length ? `ERROR ${errors[0]}` : "no errors"}`);
  await page.close();
  return shots;
}

try {
  const rows = await Promise.all(themes.map(film));
  const width = Math.min(300, Math.max(140, Math.floor(1900 / moments.length)));
  const sheet = await browser.newPage({ viewport: { width: moments.length * (width + 4), height: 300 } });
  const cell = (shot, i) =>
    `<figure style="margin:0"><img style="display:block;width:${width}px" src="data:image/png;base64,${shot}"><figcaption>${moments[i]}</figcaption></figure>`;
  await sheet.setContent(
    `<body style="margin:0;background:#888;font:12px system-ui">${rows.map((shots) => `<div style="display:flex;gap:4px">${shots.map(cell).join("")}</div>`).join("")}`,
  );
  await sheet.screenshot({ path: values.out, fullPage: true });
  console.log(values.out);
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
