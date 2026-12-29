// Motion tokens (identity spec 2026-10-11 §3.6, TWEAKS.md TW-141 / TW-146 / TW-186..188, MOTION-HARMONY 2026-10-29): every
// transition / animation in the component stylesheets (`styles/components/*.css`) takes its duration AND easing from a motion
// ROLE token (state / move / collapse / indicator / enter-exit `--motion-*`, popup `--popup-*`, overlay `--overlay-*`, the
// component variables built on them: `--toast-*`, `--action-bar-*`, …, morph icons `--*-morph-*`) or a listed exception with
// its reason. Primitives (`--duration-fast | base | slow`, `--ease-smooth | out-quad | …`) live in the theme only; a literal
// duration or curve fails; Tailwind defaults (a `transition*` / `animate-in` utility without `duration-(…)` + `ease-(…)`)
// fail; a role's duration paired with another role's easing fails; same-role components must use the same tokens. An
// exception that no longer occurs fails too (stale).
import { test } from "vitest";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const dir = new URL("../styles/components/", import.meta.url);
const theme = readFileSync(new URL("../styles/themes/shared/theme.css", import.meta.url), "utf8");

/** Literal durations kept (file → literals), by reason. */
const EXCEPTIONS: { reason: string; uses: Record<string, string[]> }[] = [
  {
    reason: "0 ms: an instant visibility / delay switch, not a motion",
    uses: {
      "calendar-year-picker": ["0ms"],
      sidebar: ["0ms"],
      "amount-input": ["0ms"],
      "transaction-row": ["0s"],
      "color-area": ["0s"],
      kpi: ["0s"],
      checkbox: ["0ms"],
      "checkbox-button-group": ["0ms"],
    },
  },
  {
    reason: "stagger delays (year cells fade after the grid, keypad rows one after the other)",
    uses: { "calendar-year-picker": ["50ms"], "amount-input": ["28ms"], "light-pad": ["18ms"], "input-otp": ["280ms", "70ms"] },
  },
  {
    reason: "autofill background hold (`9999s` keeps the browser's autofill colour from painting)",
    uses: { "input-group": ["9999s", "0s"], "number-field": ["9999s", "0s"], "search-field": ["9999s", "0s"] },
  },
  {
    reason: "looping indicators (spinners, shimmer, pulse, bounce): a period, not a transition",
    uses: {
      "run-mark": ["0.9s", "4s"],
      "chat-loader": ["1.2s", "0.15s", "0.3s", "1.4s"],
      "progress-circle": ["1s"],
      "streaming-text": ["1.4s"],
      "progress-bar": ["1.5s"],
      "text-shimmer": ["2.2s"],
      status: ["1.6s"],
      sidebar: ["1.6s"],
      "qr-code": ["1.6s", "3.2s"],
      waveform: ["1.6s"],
      "slide-to-confirm": ["1.8s", "160ms", "320ms"],
      "typing-presence": ["1.2s", "0.14s", "0.28s"],
      "transaction-row": ["900ms"],
      "morph-button": ["720ms"],
      "action-button": ["720ms"],
      "search-field": ["800ms"],
      "input-otp": ["900ms"],
      switch: ["800ms"],
    },
  },
  {
    reason:
      "light effects: turn period, one status flash, and a look / status cross-fade slow enough to read as a change of light (longer than --duration-slow)",
    uses: { "border-beam": ["6s", "1.9s", "400ms", "300ms", "1.4s"] },
  },
  {
    reason: "a dot grows with a hop once it has taken in the others: a spring over its whole length, and the wait before it",
    uses: { "color-area": ["0.75s", "0.65s", "80ms"] },
  },
  {
    reason: "a switch, not a motion: from 0.3 s after the page came, a message that is added counts as new",
    uses: { "chat-conversation": ["1ms", "0.3s"] },
  },
  {
    reason: "a row that came by itself keeps its tint long enough to be found",
    uses: { table: ["1.4s"] },
  },
  {
    reason: "a wish turns pale only when the device takes longer than this: a wait, not a duration",
    uses: { "light-pad": ["250ms"], "climate-dial": ["250ms", "0ms"] },
  },
  { reason: "a wait, not a duration: the parts of a stepper that closes stay to be seen until they have arrived", uses: { "number-stepper": ["0s"] } },
  { reason: "the script says how long the motor needs; none until something moves", uses: { "blind-control": ["0ms"] } },
  { reason: "the period of a ring that waits for the lock", uses: { "door-lock": ["1s"] } },
  { reason: "bars read from a file grow one after the other: delay per bar, not a duration", uses: { waveform: ["4ms"] } },
  {
    reason: "bars of a day rise one after the other, words come once the larger ones have passed: waits, not durations",
    uses: { "device-tile": ["90ms", "9ms", "200ms"] },
  },
  { reason: "a wait, not a duration: the button comes once the tile has made room for it", uses: { "sensor-tile": ["160ms", "0s"] } },
  { reason: "power drifts for a while and comes to rest: how long, not a transition", uses: { "energy-flow": ["6.3s"] } },
  { reason: "the period of a wave that says the line is open, and the way of the wave from bar to bar", uses: { "camera-tile": ["1.4s", "90ms"] } },
  {
    reason: "a wait, not a duration: the title comes once the picture has grown; a leaning picture follows the finger at once",
    uses: { "tv-remote": ["160ms", "0s"] },
  },
  { reason: "a wait, not a duration: the lines under the sentence come back once the options are gone", uses: { "rule-sentence": ["110ms", "0s"] } },
  { reason: "waits, not durations: settings come one after the other once the garden is gone", uses: { "watering-zones": ["60ms", "88ms", "116ms"] } },
  {
    reason: "waits, not durations: one part after the other, and none on the way back",
    uses: {
      "artifact-card": ["0s", "0ms", "90ms", "120ms", "130ms", "170ms", "210ms"],
      "effort-slider": ["60ms", "70ms", "220ms"],
      "model-picker": ["0ms", "60ms", "90ms"],
      "selection-actions": ["60ms"],
    },
  },
  {
    reason:
      "the menu and the aside are moved by a spring: names, marks, arrows and the title of the page keep pace with it, which no role token does (timing of the approved shell mock)",
    uses: { sidebar: ["160ms", "180ms", "240ms"], "app-layout": ["140ms", "160ms", "240ms"] },
  },
  { reason: 'a hold, not a motion: "Done" stays readable while the field dissolves', uses: { "generating-frame": ["900ms"] } },
  {
    reason: "a refused copy shakes its icon once: a physical gesture, not a transition",
    uses: { "chat-message-actions": ["320ms"], "code-block": ["320ms"], "copy-button": ["320ms"] },
  },
  { reason: "a wait, not a motion: a spinner for something that is usually there at once", uses: { "story-viewer": ["0.4s"], "ticket-stub": ["0.4s"] } },
  { reason: "MASONRY lane owns masonry.css (bento item hover; to migrate to the state role there)", uses: { masonry: ["150ms"] } },
  {
    reason:
      "documented duration props (PressableFeedback `duration` / `releaseDuration` defaults: CSS fallbacks of the variables the props write; M3 ripple fade); 1 ms = reduced-motion end state",
    uses: { "pressable-feedback": ["150ms", "375ms", "1ms", "200ms", "2000ms", "300ms"] },
  },
  {
    reason:
      "pointer-tracked tilt: an 80 ms follow while the pointer moves, a slow 400–500 ms settle / glare fade on leave (physical feel, longer than --duration-slow)",
    uses: { "holo-card": ["500ms", "80ms", "400ms"] },
  },
  {
    reason: "app shell: colours and arrow go with the sprung way of its panels (`TRAVEL` 280, `ARRIVE` 240 in cdk/app-shell), bones light up one after another",
    uses: { "app-layout": ["280ms", "260ms"], navbar: ["240ms"], sidebar: ["90ms", "180ms", "270ms"] },
  },
];

const LITERAL = /(?<![\w.-])(\d+(?:\.\d+)?m?s)\b|(?<![\w-])duration-(\d+)(?![\w.])/g;

function literals(): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".css") && f !== "index.css")) {
    const name = file.slice(0, -4);
    const css = readFileSync(new URL(file, dir), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of css.matchAll(LITERAL)) {
      const value = m[1] ?? `duration-${m[2]}`;
      (found.get(name) ?? found.set(name, new Set()).get(name)!).add(value);
    }
  }
  return found;
}

test("theme declares the motion tokens and the standard easing", () => {
  assert.match(theme, /--duration-fast: 120ms;/);
  assert.match(theme, /--duration-base: 180ms;/);
  assert.match(theme, /--duration-slow: 260ms;/);
  assert.match(theme, /--ease-smooth: cubic-bezier\(0\.2, 0, 0, 1\);/);
  // Overlay motion (TW-146): Sheet's iOS sheet timing, shared by Drawer / Sheet / Modal.
  assert.match(theme, /--overlay-ease: cubic-bezier\(0\.32, 0\.72, 0, 1\);/);
  assert.match(theme, /--overlay-duration: 500ms;/);
  assert.match(theme, /--overlay-fade-duration: 400ms;/);
  assert.match(theme, /--overlay-exit-duration: var\(--duration-slow\);/);
});

/** Overlay panels (role "overlay", TW-146 / TW-186): enter, backdrop fade and exit only from the overlay tokens. */
const OVERLAYS: Record<string, RegExp> = {
  drawer: /[\s\S]*/,
  sheet: /[\s\S]*/,
  modal: /[\s\S]*/,
  "alert-dialog": /[\s\S]*/,
  command: /[\s\S]*/,
  // Backdrop fade. The menu and the aside of `AppLayout` over a phone are moved by springs of `@rivetjs/cdk/app-shell`, not by CSS.
  lightbox: /\.lightbox__backdrop \{[\s\S]*?\n\}/,
};

test("overlay panels (Drawer / Sheet / Modal / AlertDialog / Command / Lightbox) take their timing from the overlay tokens only", () => {
  for (const [name, part] of Object.entries(OVERLAYS)) {
    const css = readFileSync(new URL(`${name}.css`, dir), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const block = css.match(part)?.[0] ?? "";
    assert.ok(block, `${name}: overlay rules not found`);
    assert.doesNotMatch(block, /cubic-bezier\(0\.32/, `${name}: literal sheet curve`);
    if (part.source !== "[\\s\\S]*")
      assert.doesNotMatch(block, /cubic-bezier|--duration-(fast|base|slow)|--ease-/, `${name}: primitive / literal timing in an overlay part`);
    assert.match(block, /--overlay-(duration|fade-duration)/, `${name}: enter`);
    assert.match(block, /--overlay-exit-duration/, `${name}: exit`);
    assert.match(block, /--overlay-ease/, `${name}: curve`);
  }
});

test("every duration in component CSS is a motion token or a listed exception", () => {
  const allowed = new Map<string, Set<string>>();
  for (const { uses } of EXCEPTIONS)
    for (const [file, list] of Object.entries(uses)) for (const u of list) (allowed.get(file) ?? allowed.set(file, new Set()).get(file)!).add(u);
  const found = literals();
  const unlisted = [...found].flatMap(([file, set]) => [...set].filter((u) => !allowed.get(file)?.has(u)).map((u) => `${file}.css ${u}`));
  assert.deepEqual(unlisted, [], "literal duration: use var(--duration-fast | base | slow) / duration-(--duration-*) or list it with a reason");
  const stale = [...allowed].flatMap(([file, set]) => [...set].filter((u) => !found.get(file)?.has(u)).map((u) => `${file}.css ${u}`));
  assert.deepEqual(stale, [], "exception no longer occurs: remove it");
});

test("theme declares the motion role tokens on the primitives", () => {
  for (const [token, value] of [
    ["--motion-state-duration", "var(--duration-fast)"],
    ["--motion-state-ease", "var(--ease-smooth)"],
    ["--motion-move-duration", "var(--duration-base)"],
    ["--motion-move-ease", "var(--ease-smooth)"],
    ["--motion-collapse-duration", "var(--duration-base)"],
    ["--motion-collapse-ease", "var(--ease-out-quad)"],
    ["--motion-indicator-duration", "var(--duration-base)"],
    ["--motion-indicator-ease", "var(--ease-out-fluid)"],
    ["--motion-enter-duration", "var(--duration-slow)"],
    ["--motion-exit-duration", "var(--duration-base)"],
    ["--motion-enter-ease", "var(--ease-out-fluid)"],
    ["--popup-duration", "var(--duration-fast)"],
    ["--popup-exit-duration", "var(--duration-fast)"],
    ["--popup-ease", "var(--ease-smooth)"],
  ])
    assert.ok(theme.includes(`${token}: ${value};`), `${token}: ${value}`);
});

/** Primitive / literal timing kept in component CSS (file → exact matches), by reason. Everything else uses role tokens. */
const PRIMITIVE_EXCEPTIONS: { reason: string; uses: Record<string, string[]> }[] = [
  {
    reason: "checkmark / check draws: a linear stroke reveal (the fill animates on the role tokens around it)",
    uses: {
      checkbox: ["var(--ease-linear"],
      "checkbox-button-group": ["var(--ease-linear"],
      "list-box-item": ["var(--duration-base) linear"],
      "menu-item": ["var(--duration-fast) linear"],
      stepper: ["var(--duration-slow) var(--ease-out", "ease-out"],
    },
  },
  { reason: "0 ms visibility switches (instant, not a motion)", uses: { "calendar-year-picker": ["0ms linear"] } },
  { reason: "autofill background hold", uses: { "input-group": ["ease-in-out"], "number-field": ["ease-in-out"], "search-field": ["ease-in-out"] } },
  {
    reason: "looping indicators: a period + its curve, not a transition",
    uses: {
      "run-mark": ["0.9s linear"],
      "chat-loader": ["var(--ease-in-out", "ease-in-out"],
      "door-lock": ["ease-in-out"],
      "morph-button": ["720ms linear"],
      "action-button": ["720ms linear"],
      "search-field": ["800ms linear"],
      switch: ["800ms linear"],
      "progress-circle": ["1s linear"],
      "progress-bar": ["cubic-bezier"],
      "qr-code": ["1.6s linear", "ease-in-out"],
      waveform: ["ease-in-out"],
      "input-otp": ["ease-in-out"],
      "slide-to-confirm": ["ease-in-out"],
      status: ["cubic-bezier"],
      sidebar: ["ease-in-out"],
      "streaming-text": ["var(--ease-smooth"],
      "transaction-row": ["900ms linear"],
    },
  },
  { reason: "the card fades with the canvas on it, which draws this curve itself", uses: { "home-plan": ["var(--duration-slow)", "ease-in-out"] } },
  {
    reason: "what fades or turns along with the spring of the menu (timing of the approved shell mock)",
    uses: { sidebar: ["ease-out", "cubic-bezier"], "app-layout": ["ease-out"] },
  },
  { reason: "a motor moves at an even speed", uses: { "blind-control": ["0ms) linear"] } },
  { reason: "power drifts at an even speed, then comes to rest (the curve is in the keyframes)", uses: { "energy-flow": ["6.3s linear"] } },
  {
    reason: "light effects: looping drift and the status flash / cross-fade curves",
    uses: { "border-beam": ["ease-in-out", "var(--ease-out", "cubic-bezier", "1.4s linear"] },
  },
  {
    reason: "a refused copy shakes its icon once (it slows down like a real shake)",
    uses: { "chat-message-actions": ["ease-out"], "code-block": ["ease-out"], "copy-button": ["ease-out"] },
  },
  {
    reason: "small round things arrive with a hop",
    uses: { "artifact-card": ["cubic-bezier"], "effort-slider": ["cubic-bezier"], "model-picker": ["cubic-bezier"], "selection-actions": ["cubic-bezier"] },
  },
  { reason: "MASONRY lane owns masonry.css", uses: { masonry: ["var(--ease-out", "ease-out"] } },
  {
    reason: "PressableFeedback duration props (M3 ripple / hold-confirm curves; documented defaults)",
    uses: { "pressable-feedback": ["var(--duration-fast) linear", "cubic-bezier", "375ms linear", "2000ms) linear", "var(--ease-out"] },
  },
  { reason: "pointer-tracked HoloCard tilt / glare (physical settle, own curve)", uses: { "holo-card": ["var(--ease-out"] } },
];

// Primitive durations, primitive / keyword easings and literal curves (CSS values and Tailwind utilities).
const PRIMITIVE =
  /var\(--duration-(?:fast|base|slow)\)(?: (?:linear|var\(--ease-[\w-]+))?|duration-\(--duration-(?:fast|base|slow)\)|var\(--ease-(?:smooth|out|in|in-out|linear|out-quad|out-quart|out-fluid)\b|(?<![\w(-])ease-(?:out|in|in-out|linear|smooth|out-quad|out-quart|out-fluid)(?![\w-])|cubic-bezier|\d+(?:\.\d+)?m?s\)? linear\b/g;

function cssOf(file: string): string {
  return readFileSync(new URL(file, dir), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
}
const files = (): string[] => readdirSync(dir).filter((f) => f.endsWith(".css") && f !== "index.css");

test("component CSS has no primitive or literal timing outside listed exceptions (role tokens only)", () => {
  const allowed = new Map<string, string[]>();
  for (const { uses } of PRIMITIVE_EXCEPTIONS) for (const [file, list] of Object.entries(uses)) allowed.set(file, [...(allowed.get(file) ?? []), ...list]);
  const unlisted: string[] = [];
  const used = new Set<string>();
  for (const file of files()) {
    const name = file.slice(0, -4);
    // Keyframe bodies hold no timing; `@keyframes` names may contain "ease"-like words.
    const css = cssOf(file).replace(/@keyframes[\s\S]*?\n\}/g, "");
    for (const m of css.matchAll(PRIMITIVE)) {
      const list = allowed.get(name) ?? [];
      const hit = list.findIndex((u) => m[0].startsWith(u) || u.startsWith(m[0]));
      if (hit < 0) unlisted.push(`${file}: ${m[0]}`);
      else used.add(`${name}\u0000${list[hit]}`);
    }
  }
  assert.deepEqual(unlisted, [], "primitive / literal timing: use the role tokens (--motion-*, --popup-*, --overlay-*) or list it with a reason");
  const stale = [...allowed].flatMap(([file, list]) => list.filter((u) => !used.has(`${file}\u0000${u}`)).map((u) => `${file}.css ${u}`));
  assert.deepEqual([...new Set(stale)], [], "primitive exception no longer occurs: remove it");
});

test("every animating Tailwind utility names its duration and easing (no Tailwind 150 ms defaults)", () => {
  const missing: string[] = [];
  for (const file of files()) {
    const lines = cssOf(file).split("\n");
    for (const [i, line] of lines.entries()) {
      if (!/@apply/.test(line)) continue;
      const utils = line
        .slice(line.indexOf("@apply") + 6)
        .replace(/[;}].*$/, "")
        .trim()
        .split(/\s+/);
      const animates = utils.some((u) => /^(transition(-[\w[\],-]+)?|animate-(in|out))$/.test(u) && u !== "transition-none");
      if (!animates) continue;
      // An exit / variant rule may inherit the easing of its enter rule; the duration must still be explicit.
      // A duration with a fallback chain is set on the next line (`animation-duration: var(--x, var(--role))`).
      const hasDuration = utils.some((u) => /^duration-\(--/.test(u)) || /^\s*(animation|transition)-duration: var\(--/.test(lines[i + 1] ?? "");
      const hasEase = utils.some((u) => /^ease-\(--/.test(u));
      if (!hasDuration || !hasEase) missing.push(`${file}: ${line.trim()}`);
    }
  }
  assert.deepEqual(missing, [], "add duration-(--<role>-duration) ease-(--<role>-ease)");
});

/** Allowed duration → easing pairs of the shared roles (a role's duration never runs on another role's curve). */
const PAIRS: Record<string, string[]> = {
  "--motion-state-duration": ["--motion-state-ease"],
  "--motion-move-duration": ["--motion-move-ease"],
  "--motion-collapse-duration": ["--motion-collapse-ease"],
  "--motion-indicator-duration": ["--motion-indicator-ease"],
  "--motion-enter-duration": ["--motion-enter-ease"],
  "--motion-exit-duration": ["--motion-enter-ease"],
  "--popup-duration": ["--popup-ease"],
  "--popup-exit-duration": ["--popup-ease"],
  "--overlay-duration": ["--overlay-ease"],
  "--overlay-fade-duration": ["--overlay-ease"],
  "--overlay-exit-duration": ["--overlay-ease"],
};
const STATE_PROPS = /^(color|background-color|background|border-color|outline-color|box-shadow|text-decoration-color|fill|stroke)$/;
const MOVE_PROPS = /^(transform|translate|rotate|scale)$/;

test("role tokens are paired and match the animated property (same role = same duration + easing)", () => {
  const bad: string[] = [];
  for (const file of files()) {
    const css = cssOf(file);
    // CSS `transition:` lists.
    for (const m of css.matchAll(/\btransition:([^;{}]*);/g))
      for (const item of m[1]!.split(/,(?![^(]*\))/)) {
        const prop = item.trim().split(/\s+/)[0] ?? "";
        const dur = item.match(/var\((--(?:motion|popup|overlay)-[\w-]*duration)\)/)?.[1];
        const ease = item.match(/var\((--(?:motion|popup|overlay)-[\w-]*ease)\)/)?.[1];
        if (dur && ease && !PAIRS[dur]?.includes(ease)) bad.push(`${file}: ${item.trim()} (pair)`);
        if (dur && STATE_PROPS.test(prop) && /--motion-(move|collapse|indicator)/.test(dur)) bad.push(`${file}: ${item.trim()} (colour on a motion role)`);
        if (dur && MOVE_PROPS.test(prop) && /--motion-(state|collapse)/.test(dur)) bad.push(`${file}: ${item.trim()} (transform on the state / collapse role)`);
      }
    // Tailwind utilities.
    for (const line of css.split("\n")) {
      const dur = line.match(/\bduration-\((--(?:motion|popup|overlay)-[\w-]*duration)\)/)?.[1];
      const ease = line.match(/\bease-\((--(?:motion|popup|overlay)-[\w-]*ease)\)/)?.[1];
      if (dur && ease && !PAIRS[dur]?.includes(ease)) bad.push(`${file}: ${line.trim()} (pair)`);
    }
  }
  assert.deepEqual(bad, []);
});

/** Same role, same tokens: components that animate the same kind of thing (file → pattern their rules must contain). */
const SAME_ROLE: { role: string; files: string[]; must: RegExp[] }[] = [
  {
    role: "popup (enter + exit)",
    files: [
      "autocomplete",
      "color-picker",
      "combo-box",
      "date-picker",
      "date-range-picker",
      "dropdown",
      "hover-card",
      "popover",
      "select",
      "time-picker",
      "tooltip",
    ],
    must: [/animate-in duration-\(--popup-duration\) ease-\(--popup-ease\)/, /animate-out duration-\(--popup-exit-duration\) ease-\(--popup-ease\)/],
  },
  {
    role: "collapse (panel height)",
    files: ["accordion", "disclosure", "error-message", "field-error"],
    must: [/height var\(--motion-collapse-duration\) var\(--motion-collapse-ease\)/],
  },
  {
    role: "selection indicator",
    files: ["tabs", "segment"],
    // Moved by the cdk (`selection-mark`), so CSS must not move it too.
    must: [/__indicator \{[^}]*\btransition: none;/],
  },
  {
    role: "entrance (toast / action bar)",
    files: ["toast", "action-bar"],
    must: [/var\(--motion-enter-duration\)/, /var\(--motion-exit-duration\)/, /var\(--motion-enter-ease\)/],
  },
];

test("same-role components use the same role tokens", () => {
  const bad: string[] = [];
  for (const { role, files: list, must } of SAME_ROLE)
    for (const name of list) {
      const css = cssOf(`${name}.css`);
      for (const re of must) if (!re.test(css)) bad.push(`${name}.css: ${role} ${re.source}`);
    }
  assert.deepEqual(bad, []);
});
