// `@rivetjs/cdk/morph-button` in Chromium: every change ends on the CSS of its status, a change half way goes on from place and
// speed, words of any length, the pull, and the geometry of the line that is a loader and then a check.
import { Check } from "lucide";
import { afterEach, describe, expect, it, vi } from "vitest";

import { attachLoaderLine, attachMorphButton, LOADER_CHECK, LOADER_REST, LOADER_TRACK } from "../morph-button/index.tsx";
import type { MorphButtonController, MorphButtonOptions, MorphButtonStatus } from "../morph-button/index.tsx";
import { sharedLetters } from "../text-transition/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  vi.restoreAllMocks();
  detach?.();
  detach = undefined;
  host?.remove();
  document.body.removeAttribute("style");
  scrollTo(0, 0);
});

const STYLE = `
.mb { position: relative; display: inline-block; font: 500 16px/20px monospace }
.mb button[data-morph-press] { position: relative; z-index: 1; display: block; height: 48px; padding: 0 24px; border: 0; background: none; font: inherit }
.mb[data-status=card] > button[data-morph-press] { visibility: hidden }
.place { position: absolute; inset: 0; display: grid; grid-template: 100% / 100%; place-items: center }
.start .place { justify-items: start } .end .place { justify-items: end }
.shape { position: relative; width: max-content; height: 48px; border-radius: 24px; overflow: clip; translate: var(--morph-button-shift, 0px) 0; background: rgb(0 0 255); max-width: calc(100vw - 32px) }
.mb[data-status=idle] .shape { width: 100%; height: 100% }
.mb[data-status=failed] .shape { background: rgb(255 0 0) }
.mb[data-look=bar][data-status=pending] .shape { height: 56px; min-width: 224px; border-radius: 28px }
.mb[data-look=bar][data-status=done] .shape { width: 56px; height: 56px; border-radius: 28px }
.mb[data-status=card] .shape { height: auto; touch-action: pan-x }
.size { display: none; visibility: hidden; padding: 0 50px 0 24px; white-space: nowrap }
.mb[data-status=pending] [data-morph-size=pending], .mb[data-status=failed] [data-morph-size=failed], .mb[data-look=word][data-status=done] [data-morph-size=done] { display: block }
.word { position: absolute; inset-inline-start: 24px; top: 14px; width: max-content; white-space: nowrap }
.mb[data-look=bar][data-status=pending] .word { inset-inline-start: 62px; top: 9px; font-size: 14px }
.photo { position: absolute; width: 64px; height: 64px; inset-inline-start: -4px; top: -4px; border-radius: 32px; transform: scale(.6875) }
.mb:is([data-status=idle], [data-status=failed]) .photo { inset-inline-start: 2px; top: -8px; transform: scale(0) }
.mb[data-status=card] .photo { inset-inline-start: 12px; top: 12px; border-radius: 12px; transform: none }
.disc { position: absolute; width: 62px; height: 62px; inset-inline-start: -3px; top: -3px; transform: scale(0) }
.mb[data-status=done] .disc { transform: none }
.bar { position: absolute; inset-inline: 62px 24px; top: 36px; height: 4px; transform: scaleX(0); visibility: hidden }
.mb[data-status=pending] .bar { transform: none; visibility: visible }
.fill { display: block; height: 100%; transform: translateX(calc((var(--morph-button-progress, 0) - 1) * 100%)); transition: transform 180ms linear }
.bar[data-unknown] > .fill { position: absolute; left: 0; width: 40% }
.mb[data-status=pending] .bar[data-unknown] > .fill { animation: wait 1.3s linear infinite } @keyframes wait { from { transform: translateX(-100%) } to { transform: translateX(250%) } }
.amount { position: absolute; inset-inline-end: 24px }
.mb:not([data-status=pending]) .amount { opacity: 0 }
.card { display: none; box-sizing: border-box; min-width: 288px; height: 88px; padding: 12px 12px 12px 88px }
.mb[data-status=card] > * > * > .card, .mb[data-leaving] > * > * > .card { display: flex }
.loader { position: absolute; inset-inline-end: 20px; top: 14px; width: 20px; height: 20px }
.loader[data-loader-line=spin] { animation: turn 720ms linear infinite } @keyframes turn { to { rotate: -360deg } }
.error { position: absolute; top: 100%; left: 0; width: 300px; margin: 0 }
.mb:not([data-status=failed]) .error { opacity: 0; translate: 0 -24px }
`;

const LABELS = { idle: "Send photo", pending: "Sending", failed: "Try again", done: "Sent" };

function mount(look: "bar" | "word", options: MorphButtonOptions = {}, given: Partial<typeof LABELS> = {}, status: MorphButtonStatus = "idle") {
  const labels = { ...LABELS, ...given };
  host = document.createElement("div");
  host.style.cssText = "padding:120px 0;text-align:center";
  const bar = `<span class="bar" data-morph-bar><span class="fill" data-morph-fill></span></span><span class="amount" data-morph-amount></span>
    <span class="photo" data-morph-photo></span><span class="disc" data-morph-disc><svg data-morph-check viewBox="0 0 24 24"><path d="${LOADER_CHECK}"></path></svg></span>`;
  const loader = `<svg class="loader" data-morph-loader viewBox="0 0 24 24"><path d="${LOADER_TRACK.path}"></path></svg>`;
  host.innerHTML = `<style>${STYLE}</style><div class="mb ${options.align ?? "center"}" data-morph-button data-status="${status}" data-look="${look}">
    <div class="place" data-morph-place><p class="error" data-morph-error>No connection</p><div class="shape" data-morph-shape>
      ${(["pending", "failed", "done"] as const).map((name) => `<span class="size" data-morph-size="${name}">${labels[name]}</span>`).join("")}
      <div data-morph-words><span class="word" data-morph-word></span></div>${look === "bar" ? bar : loader}
      <div class="card" data-morph-card tabindex="-1"><b>Sent to Maya</b><button data-undo>Undo</button></div></div></div>
    <button type="button" data-morph-press><span data-morph-label>${labels.idle}</span></button></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-morph-button]")!;
  const morph = attachMorphButton(root, options);
  detach = () => morph.destroy();
  const get = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const shape = get("[data-morph-shape]");
  const box = () => shape.getBoundingClientRect();
  /** The words that can be read, old ones that are leaving too. */
  const words = () => [...root.querySelectorAll("[data-morph-word]")].map((word) => word.firstChild?.nodeValue ?? "").join("|");
  return { root, morph, shape, get, box, words };
}
const settled = async (morph: MorphButtonController) => {
  for (const end = performance.now() + 5000; morph.isMoving && performance.now() < end;) await frame();
  expect(morph.isMoving).toBe(false);
  // The line of a new loader may still be growing: it goes on by itself.
  await Promise.all([...host!.querySelectorAll("[data-loader-line=spin] path")].flatMap((path) => path.getAnimations().map(({ finished }) => finished)));
};

/** What is left at rest: nothing but the CSS. */
const expectClean = ({ root, shape, get }: ReturnType<typeof mount>) => {
  expect(root.hasAttribute("data-moving")).toBe(false);
  expect(root.hasAttribute("data-leaving")).toBe(false);
  expect(shape.getAttribute("style") ?? "").toBe("");
  expect(get("[data-morph-card]").getAttribute("style") ?? "").toBe("");
  expect(root.querySelector("[data-morph-disc]")?.getAttribute("style") ?? "").toBe("");
  expect(root.querySelectorAll("[data-morph-word]")).toHaveLength(1);
  expect(root.querySelector("[data-text-stage]")).toBe(null);
  const left = root.getAnimations({ subtree: true }).filter((animation) => !(animation instanceof CSSAnimation));
  const named = left.map(({ effect, playState }) => {
    const { target } = effect as KeyframeEffect;
    return `${root.dataset.status} ${playState} ${target!.outerHTML.slice(0, 90)} ${JSON.stringify((effect as KeyframeEffect).getKeyframes()[0])}`;
  });
  expect(named).toEqual([]);
};

const STATUSES: MorphButtonStatus[] = ["idle", "pending", "failed", "done", "card"];

describe("morph button", () => {
  for (const look of ["bar", "word"] as const)
    it(`${look}: every change ends on the CSS of its status, there and back`, async () => {
      const all = mount(look);
      const { morph, root, words, box } = all;
      const rests = new Map<string, number>();
      for (const from of STATUSES)
        for (const to of STATUSES) {
          if (from === to) continue;
          morph.go(from);
          await sleep(20);
          morph.go(to);
          expect(root.dataset.status).toBe(to);
        }
      for (const next of [...STATUSES, ...[...STATUSES].reverse()]) {
        morph.go(next);
        await settled(morph);
        expectClean(all);
        const word = next === "card" || (next === "done" && look === "bar") || next === "idle" ? "" : LABELS[next];
        if (next !== "idle") expect(words()).toBe(word);
        const width = Math.round(box().width);
        expect(rests.get(next) ?? width).toBe(width);
        rests.set(next, width);
      }
    });

  it("goes on from place and speed when it is turned round half way", async () => {
    const { morph, box } = mount("bar");
    const start = box().width;
    morph.go("pending");
    await sleep(120);
    const before = box();
    morph.go("idle");
    const at = box();
    // No jump, and it still grows for a moment.
    expect(Math.abs(at.width - before.width)).toBeLessThan(1);
    expect(Math.abs(at.left - before.left)).toBeLessThan(1);
    await frame();
    await frame();
    expect(box().width).toBeGreaterThan(at.width);
    await settled(morph);
    expect(box().width).toBeCloseTo(start, 1);
  });

  it("takes an answer at once, and two failures in a row", async () => {
    for (const look of ["bar", "word"] as const) {
      const all = mount(look);
      all.morph.go("pending");
      expect(all.morph.go("done")).toBeGreaterThan(0);
      await settled(all.morph);
      expect(all.root.dataset.status).toBe("done");
      expectClean(all);
      for (let i = 0; i < 2; i++) {
        all.morph.go("pending");
        all.morph.go("failed");
        await sleep(30);
      }
      await settled(all.morph);
      expect(all.words()).toBe("Try again");
      expectClean(all);
      detach!();
      host!.remove();
    }
  });

  it("is one shape: solid, never two, and the page around it stays", async () => {
    const { morph, root, shape } = mount("bar");
    const room = root.getBoundingClientRect();
    for (const next of ["pending", "done", "card", "idle"] as const) {
      morph.go(next);
      for (let i = 0; i < 6; i++) {
        await sleep(30);
        expect(getComputedStyle(shape).opacity).toBe("1");
        const now = root.getBoundingClientRect();
        expect([now.left, now.top, now.width, now.height]).toEqual([room.left, room.top, room.width, room.height]);
      }
    }
    await settled(morph);
  });

  it("gives every status the width of its words, whatever they are", async () => {
    for (const labels of [
      { idle: "Зберегти", pending: "Завантаження", failed: "Спробувати ще раз", done: "Готово" },
      { idle: "Ок", pending: "👩‍👩‍👧 Übertragung läuft…", failed: "Nochmal", done: "e\u0301" },
    ]) {
      const { morph, root, box } = mount("word", {}, labels);
      for (const next of ["pending", "failed", "done"] as const) {
        morph.go(next);
        await settled(morph);
        const word = root.querySelector("[data-morph-word]")!.getBoundingClientRect();
        expect(word.left - box().left).toBeCloseTo(24, 0);
        expect(box().right - word.right).toBeCloseTo(50, 0);
        expect(root.querySelector("[data-morph-word]")!.textContent).toBe(labels[next]);
      }
      detach!();
      host!.remove();
    }
  });

  it("never leaves the button without a word, and does not cut a grapheme", async () => {
    const { morph, root } = mount("word", {}, { idle: "Save 👩‍👩‍👧", pending: "Loading" });
    morph.go("pending");
    const units = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const letters = [...root.querySelectorAll<HTMLElement>("[data-text-stage] span span")];
      letters.forEach((letter) => units.add(letter.textContent!));
      if (letters.length) {
        const ink = letters.reduce((sum, letter) => sum + (getComputedStyle(letter).visibility === "hidden" ? 0 : Number(getComputedStyle(letter).opacity)), 0);
        expect(ink).toBeGreaterThan(1);
      }
      await frame();
    }
    expect(units.has("👩‍👩‍👧")).toBe(true);
    await settled(morph);
  });

  it("keeps a start of three equal letters, not one", async () => {
    const still = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-text-stage] > span:last-child > span")].filter((unit) => !unit.getAnimations().length).map((unit) => unit.textContent);
    const saving = mount("word", {}, { idle: "Save", pending: "Saving" });
    saving.morph.go("pending");
    expect(still(saving.root)).toEqual(["S", "a", "v"]);
    detach!();
    host!.remove();
    const other = mount("word", {}, { idle: "Зберегти", pending: "Завантаження" });
    other.morph.go("pending");
    expect(still(other.root)).toEqual([]);
  });

  it("changes words the way it is told", async () => {
    const { morph, root } = mount("word", { textAnimation: sharedLetters }, { idle: "Listen", pending: "Silent" });
    morph.go("pending");
    const moved = [...root.querySelectorAll<HTMLElement>("[data-text-stage] > span:last-child > span")].filter((unit) => unit.style.zIndex);
    expect(moved.map((unit) => unit.textContent).join("")).toBe("ient");
    await settled(morph);
    expect(root.querySelector("[data-morph-word]")!.innerHTML).toBe("Silent");
  });

  it("takes a label that changes while it rests", async () => {
    const { morph, root, get, words } = mount("word");
    get("[data-morph-label]").textContent = "Надіслати фото";
    get("[data-morph-size=pending]").textContent = "Надсилання";
    const room = root.offsetWidth;
    morph.go("pending");
    await settled(morph);
    expect(words()).toBe("Надсилання");
    get("[data-morph-size=pending]").textContent = "Ще трохи";
    morph.go("pending");
    expect(words()).toBe("Ще трохи");
    morph.go("idle");
    await settled(morph);
    expect(root.offsetWidth).toBe(room);
    expect(get("[data-morph-shape]").offsetWidth).toBe(room);
  });

  it("stays on a narrow screen, in both directions of reading", async () => {
    for (const dir of ["ltr", "rtl"])
      for (const align of ["start", "center", "end"] as const) {
        const all = mount("bar", { align }, { idle: "Go", pending: "Übertragung läuft noch", failed: "Bitte noch einmal versuchen" });
        // As in an iframe of 320 px: the button at one edge or the other.
        const width = document.documentElement.clientWidth;
        host!.dir = dir;
        for (const edge of ["left", "right"] as const) {
          Object.assign(all.root.style, { position: "absolute", left: "", right: "", [edge]: "16px" });
          for (const next of ["pending", "failed", "done", "card", "idle"] as const) {
            all.morph.go(next);
            await sleep(16);
            all.morph.destroy();
            const again = attachMorphButton(all.root, { align });
            detach = () => again.destroy();
            all.morph = again;
            const { left, right } = all.box();
            expect(left).toBeGreaterThan(15.4);
            expect(right).toBeLessThan(width - 15.4);
          }
        }
        detach!();
        host!.remove();
      }
  });

  /** The label of the button as the app wrote it, with elements in it. */
  const rich = (root: HTMLElement) => {
    const label = root.querySelector<HTMLElement>("[data-morph-label]")!;
    label.innerHTML = 'Pay <b>$24</b><span hidden=""> now</span>';
    label.style.display = "inline-block";
    return label;
  };

  it("a label with elements in it goes and comes back as it is, never as letters", async () => {
    const all = mount("word");
    const label = rich(all.root);
    const style = document.createElement("style");
    style.textContent = ".mb:not([data-status=idle]) [data-morph-label], .mb[data-moving] [data-morph-label] { opacity: 0 }";
    host!.append(style);
    const opacity = () => Number(getComputedStyle(label).opacity);
    all.morph.go("pending");
    expect(all.words()).not.toContain("Pay");
    expect(opacity()).toBeCloseTo(1, 1);
    await sleep(50);
    expect(opacity()).toBeGreaterThan(0);
    await settled(all.morph);
    expect(opacity()).toBe(0);
    expect(all.words()).toBe("Sending");
    all.morph.go("idle");
    expect(all.words()).not.toContain("Pay");
    expect(opacity()).toBe(0);
    // Turned round while it comes: from what is seen, no jump.
    await vi.waitFor(() => expect(opacity()).toBeGreaterThan(0.2), { interval: 4 });
    const seen = opacity();
    all.morph.go("pending");
    expect(Math.abs(opacity() - seen)).toBeLessThan(0.15);
    all.morph.go("idle");
    await settled(all.morph);
    expect(opacity()).toBe(1);
    expect(label.innerHTML).toBe('Pay <b>$24</b><span hidden=""> now</span>');
    expectClean(all);
  });

  it("writes how much is done the way it is told, also when the bar fills up", async () => {
    const { morph, root } = mount("bar", { format: (percent) => `${Math.round(percent / 10)} of 10 files` });
    const read = () => root.querySelector("[data-morph-amount]")!.textContent;
    morph.go("pending");
    morph.progress(30);
    await vi.waitFor(() => expect(read()).toBe("3 of 10 files"));
    morph.go("done");
    await vi.waitFor(() => expect(read()).toBe("10 of 10 files"));
    await settled(morph);
  });

  it("opened while the disc already covers it, the card changes its color at once below", async () => {
    const { morph, root, shape, get } = mount("bar");
    morph.go("pending");
    await settled(morph);
    morph.go("done");
    const isCovered = () => new DOMMatrix(getComputedStyle(get("[data-morph-disc]")).transform).a > 0.95;
    for (const end = performance.now() + 3000; !isCovered() && performance.now() < end;) await frame();
    expect(root.hasAttribute("data-moving")).toBe(true);
    host!.querySelector("style")!.append(".mb[data-status=card] .shape { background: rgb(255 255 255) }");
    const animate = vi.spyOn(shape, "animate");
    morph.go("card");
    const colors = animate.mock.calls.filter(([frames]) => JSON.stringify(frames).includes("backgroundColor"));
    expect(colors).toHaveLength(1);
    expect((colors[0]![1] as KeyframeAnimationOptions).duration).toBeLessThan(150);
    await settled(morph);
  });

  it("draws only a check that is marked: another icon comes in with its disc", async () => {
    const { morph, root, get } = mount("bar");
    get("[data-morph-disc]").innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 4h16"></path></svg>';
    detach!();
    const own = attachMorphButton(root);
    detach = () => own.destroy();
    expect(morph.isMoving).toBe(false);
    own.go("pending");
    own.go("done");
    await sleep(60);
    expect(get("[data-morph-disc] path").getAnimations()).toEqual([]);
    expect(get("[data-morph-disc]").getAnimations()).toHaveLength(1);
    await settled(own);
  });

  it("a loader that only waits goes when the answer comes, and an icon takes its place", async () => {
    const { morph, root, get } = mount("word");
    detach!();
    get("[data-morph-loader]").setAttribute("data-morph-loader", "wait");
    get("[data-morph-loader]").insertAdjacentHTML("afterend", '<span data-morph-done style="position:absolute">ok</span>');
    const own = attachMorphButton(root);
    detach = () => own.destroy();
    expect(morph.isMoving).toBe(false);
    own.go("pending");
    await settled(own);
    own.go("done");
    await settled(own);
    expect(get("[data-morph-loader]").hasAttribute("data-loader-line")).toBe(false);
  });

  it("leaves another morph button in its card alone, and goes past what cannot be seen in it", async () => {
    const { morph, root, get } = mount("bar");
    const inner = root.cloneNode(true) as HTMLElement;
    inner.querySelector("[data-undo]")!.setAttribute("data-morph-item", "");
    get("[data-morph-card]").prepend(inner);
    detach!();
    const own = attachMorphButton(root);
    detach = () => own.destroy();
    expect(morph.isMoving).toBe(false);
    const press = root.querySelector<HTMLElement>(":scope > [data-morph-press]")!;
    press.focus();
    own.go("card");
    // The children of the card arrive, not the parts of the one inside.
    expect(inner.getAnimations()).toHaveLength(2);
    expect(inner.querySelector("[data-undo]")!.getAnimations()).toEqual([]);
    // The hidden card of the inner one stands before its button.
    expect(document.activeElement).toBe(inner.querySelector("[data-morph-press]"));
    await settled(own);
  });

  it("moves the focus into the card and back, and keeps it while it waits", async () => {
    const { morph, get } = mount("bar");
    const button = get<HTMLButtonElement>("[data-morph-press]");
    button.focus();
    morph.go("pending");
    expect(document.activeElement).toBe(button);
    morph.go("done");
    expect(document.activeElement).toBe(button);
    morph.go("card");
    expect(document.activeElement).toBe(get("[data-undo]"));
    await settled(morph);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    expect(morph.status).toBe("idle");
    expect(document.activeElement).toBe(button);
    await settled(morph);
    // Somebody who is elsewhere stays there.
    button.blur();
    morph.go("card");
    expect(document.activeElement).toBe(document.body);
  });

  it("changes at once with reduced motion", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ matches: query.includes("reduce") }) as MediaQueryList);
    const { morph, words, box } = mount("bar");
    morph.go("pending");
    expect(morph.isMoving).toBe(false);
    expect(words()).toBe("Sending");
    expect(box().height).toBe(56);
    expect(morph.go("done")).toBe(0);
    expect(box().width).toBe(56);
  });

  it("fills the bar before it goes, also when nobody knew how much was done", async () => {
    const { morph, get } = mount("bar");
    morph.progress(undefined);
    morph.go("pending");
    expect(get("[data-morph-bar]").hasAttribute("data-unknown")).toBe(true);
    morph.progress(42.4);
    expect(get("[data-morph-amount]").firstChild!.nodeValue).toBe("42%");
    expect(get("[data-morph-fill]").style.getPropertyValue("--morph-button-progress")).toBe("0.424");
    await sleep(200);
    morph.go("done");
    expect(get("[data-morph-fill]").style.getPropertyValue("--morph-button-progress")).toBe("1");
    expect(get("[data-morph-amount]").firstChild!.nodeValue).toBe("100%");
    await settled(morph);
  });

  /** Where the fill is seen, in shares of the bar. */
  const filled = ({ get }: ReturnType<typeof mount>): [number, number] => {
    const bar = get("[data-morph-bar]").getBoundingClientRect();
    const fill = get("[data-morph-fill]").getBoundingClientRect();
    const share = (x: number) => Math.min(1, Math.max(0, (x - bar.left) / bar.width));
    return [share(fill.left), share(fill.right)];
  };
  /** The piece stands still at this share of its way, so a slow machine measures the same. */
  const holdPiece = ({ get }: ReturnType<typeof mount>, at: number) => {
    const [wait] = get("[data-morph-fill]").getAnimations();
    wait!.pause();
    wait!.currentTime = at * 1300;
  };

  it("a travelling piece grows to the whole bar from where it is when the answer comes", async () => {
    const all = mount("bar");
    all.morph.progress(undefined);
    all.morph.go("pending");
    await settled(all.morph);
    holdPiece(all, 0.6);
    const [left, right] = filled(all);
    expect(left).toBeGreaterThan(0.3);
    all.morph.go("done");
    const [grow] = all.get("[data-morph-fill]").getAnimations();
    grow!.pause();
    const seen = [0, 50, 100, 169].map((time) => {
      grow!.currentTime = time;
      return filled(all);
    });
    expect(seen[0]![0]).toBeCloseTo(left, 1);
    expect(seen[0]![1]).toBeCloseTo(right, 1);
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i]![0]).toBeLessThanOrEqual(seen[i - 1]![0]);
      expect(seen[i]![1]).toBeGreaterThanOrEqual(seen[i - 1]![1]);
    }
    grow!.play();
    await settled(all.morph);
    expectClean(all);
  });

  it("a travelling piece goes to the share that gets known, and stops where it is when it fails", async () => {
    const all = mount("bar");
    all.morph.progress(undefined);
    all.morph.go("pending");
    await settled(all.morph);
    holdPiece(all, 0.6);
    const [left, right] = filled(all);
    all.morph.progress(30);
    const settle = all
      .get("[data-morph-fill]")
      .getAnimations()
      .find((animation) => !(animation instanceof CSSTransition))!;
    settle.pause();
    settle.currentTime = 0;
    expect(filled(all)[0]).toBeCloseTo(left, 1);
    expect(filled(all)[1]).toBeCloseTo(right, 1);
    settle.finish();
    expect(filled(all)[0]).toBeCloseTo(0, 2);
    expect(filled(all)[1]).toBeCloseTo(0.3, 2);

    all.morph.progress(undefined);
    holdPiece(all, 0.6);
    const before = filled(all)[0];
    all.morph.go("failed");
    expect(filled(all)[0]).toBeCloseTo(before, 1);
    await settled(all.morph);
    expectClean(all);
  });
});

let time = 0;
const send = (target: EventTarget, type: string, y: number, step = 16) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: 200,
    clientY: y,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += step) });
  target.dispatchEvent(event);
};
/** Seven pixels first: the threshold is not part of the drag. */
const pull = (target: EventTarget, steps: number[], end = true, pause = 0) => {
  let y = 300;
  send(target, "pointerdown", y);
  send(window, "pointermove", (y += Math.sign(steps[0]!) * 7));
  for (const step of steps) send(window, "pointermove", (y += step));
  if (end) send(window, "pointerup", y, 1 + pause);
};
const touch = (target: EventTarget, type: string, y: number): boolean => {
  const point = new Touch({ identifier: 1, target: target as Element, clientX: 200, clientY: y });
  const event = new TouchEvent(type, { bubbles: true, cancelable: true, touches: [point] });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

describe("morph button: pull", () => {
  const open = async (options: MorphButtonOptions = {}) => {
    const all = mount("bar", options);
    all.morph.go("card");
    await settled(all.morph);
    return all;
  };

  it("lets go when the card closes under the finger", async () => {
    const { morph, box, get } = await open();
    pull(get("b"), [20, 20], false);
    morph.go("idle");
    await settled(morph);
    const rest = box();
    send(window, "pointermove", 420);
    expect(Math.abs(box().top - rest.top)).toBeLessThan(1);
    send(window, "pointerup", 420, 2);
    await settled(morph);
    expect(morph.status).toBe("idle");
    expect(Math.abs(box().top - rest.top)).toBeLessThan(1);
  });

  it("goes with the finger, one to one, without layout, and comes back from a short pull", async () => {
    const { morph, box, shape, get } = await open();
    const rest = box();
    const width = shape.offsetWidth;
    pull(get("b"), [20, 20], false);
    const now = box();
    expect(now.top + now.height / 2 - rest.top - rest.height / 2).toBeCloseTo(40, 0);
    expect(now.width).toBeLessThan(rest.width);
    expect(shape.offsetWidth).toBe(width);
    expect(Number(get("[data-morph-card]").style.opacity)).toBeLessThan(1);
    send(window, "pointerup", 347, 200);
    expect(morph.status).toBe("card");
    await sleep(700);
    expect(box().top).toBeCloseTo(rest.top, 1);
    expect(get("[data-morph-place]").getAttribute("style") ?? "").toBe("");
  });

  it("becomes the button from far, or fast, from where the finger left it", async () => {
    for (const [steps, pause] of [
      [[40, 40], 200],
      [[-40, -40], 200],
      [[15, 15], 0],
    ] as const) {
      const all = await open();
      pull(all.get("b"), [...steps], false);
      const before = all.box();
      send(window, "pointerup", 300 + Math.sign(steps[0]!) * 7 + steps[0]! + steps[1]!, 1 + pause);
      expect(all.morph.status).toBe("idle");
      expect(Math.abs(all.box().top - before.top)).toBeLessThan(1);
      expect(Math.abs(all.box().width - before.width)).toBeLessThan(1);
      await settled(all.morph);
      expectClean(all);
      detach!();
      host!.remove();
    }
  });

  it("asks first, and stays when the answer is no", async () => {
    const asked: string[] = [];
    const { morph, get, box } = await open({ onStatusChange: (status) => (asked.push(status), false) });
    const rest = box();
    pull(get("b"), [60, 60]);
    expect(asked).toEqual(["idle"]);
    expect(morph.status).toBe("card");
    await sleep(900);
    expect(box().top).toBeCloseTo(rest.top, 1);
  });

  it("keeps the page still during a pull, and never stops a scroll that is not one", async () => {
    const { get, root } = await open();
    const line = get("b");
    touch(line, "touchstart", 300);
    pull(line, [20, 20], false);
    expect(touch(line, "touchmove", 340)).toBe(true);
    send(window, "pointerup", 347, 200);
    await sleep(700);
    // Beside the card.
    touch(host!, "touchstart", 40);
    send(host!, "pointerdown", 40);
    expect(touch(host!, "touchmove", 90)).toBe(false);
    send(window, "pointerup", 90);
    // On the button at rest.
    detach!();
    host!.remove();
    const idle = mount("bar");
    const button = idle.get("[data-morph-press]");
    touch(button, "touchstart", 300);
    pull(button, [20, 20], false);
    expect(touch(button, "touchmove", 340)).toBe(false);
    expect(root.isConnected).toBe(false);
  });

  it("leaves the controls in the card alone", async () => {
    const { get, morph } = await open();
    const clicks: string[] = [];
    const undo = get<HTMLButtonElement>("[data-undo]");
    undo.addEventListener("click", () => clicks.push("undo"));
    send(undo, "pointerdown", 300);
    send(window, "pointerup", 301);
    undo.click();
    expect(clicks).toEqual(["undo"]);
    expect(morph.status).toBe("card");
  });
});

describe("loader line", () => {
  const svg = (): SVGSVGElement => {
    host = document.createElement("div");
    host.innerHTML = `<style>svg[data-loader-line=spin] { animation: turn 720ms linear infinite } @keyframes turn { to { rotate: -360deg } }</style>
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#000"><path></path></svg>`;
    document.body.append(host);
    const path = host.querySelector("path")!;
    for (const [name, value] of Object.entries(LOADER_REST)) path.setAttribute(name, value);
    return host.querySelector("svg")!;
  };
  const pointAt = (path: SVGPathElement, place: number) => path.getPointAtLength(2 * LOADER_TRACK.round + place);
  /** Head and tail of what is drawn. */
  const ends = (path: SVGPathElement) => {
    const style = getComputedStyle(path);
    const tail = -parseFloat(style.strokeDashoffset) - 2 * LOADER_TRACK.round;
    return { tail, head: tail + parseFloat(style.strokeDasharray) };
  };

  it("ends exactly on the check of lucide", () => {
    const path = svg().querySelector("path")!;
    const points = (d: string): number[][] => {
      path.setAttribute("d", d);
      const total = path.getTotalLength();
      return Array.from({ length: 9 }, (_, i) => path.getPointAtLength((total * i) / 8)).map(({ x, y }) => [x, y]);
    };
    const node = (Check as unknown as [string, { d: string }][])[0]!;
    const theirs = points(node[1].d);
    const own = points(LOADER_CHECK).reverse();
    own.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(theirs[i]![0]!, 2);
      expect(y).toBeCloseTo(theirs[i]![1]!, 2);
    });
    path.setAttribute("d", LOADER_TRACK.path);
    for (const [place, x, y] of [
      [LOADER_TRACK.start, 4, 12],
      [LOADER_TRACK.corner, 9, 17],
      [LOADER_TRACK.end, 20, 6],
    ] as const) {
      expect(pointAt(path, place).x).toBeCloseTo(x, 1);
      expect(pointAt(path, place).y).toBeCloseTo(y, 1);
    }
  });

  it("goes round on the circle and leaves it without a corner", () => {
    const path = svg().querySelector("path")!;
    for (let place = -2 * LOADER_TRACK.round; place <= 0; place += 3) {
      const { x, y } = pointAt(path, place);
      expect(Math.hypot(x - 12, y - 12)).toBeCloseTo(9.6, 1);
    }
    // Counter-clockwise: from the right side of the circle it goes up.
    const turnAt = (place: number): number => {
      const a = pointAt(path, place - 0.02);
      const b = pointAt(path, place + 0.02);
      return Math.atan2(b.y - a.y, b.x - a.x);
    };
    for (const place of [0, LOADER_TRACK.start]) {
      const bend = Math.abs(turnAt(place + 0.1) - turnAt(place - 0.1));
      expect(Math.min(bend, 2 * Math.PI - bend)).toBeLessThan(0.12);
    }
  });

  it("is not seen while it waits for its turn: a line without length would be a dot", () => {
    const picture = svg();
    const loader = attachLoaderLine(picture);
    detach = () => loader.destroy();
    loader.spin(80);
    const path = picture.querySelector("path")!;
    const [grows] = path.getAnimations();
    const seenAt = (ms: number) => ((grows!.currentTime = ms), getComputedStyle(path).visibility);
    expect([0, 79, 81, 200].map(seenAt)).toEqual(["hidden", "hidden", "visible", "visible"]);
  });

  it("keeps one length from the turning line to the check, and starts at the angle it had", async () => {
    const picture = svg();
    const path = picture.querySelector("path")!;
    const loader = attachLoaderLine(picture);
    detach = () => loader.destroy();
    loader.spin();
    await sleep(900);
    expect(ends(path).head - ends(path).tail).toBeCloseTo(LOADER_TRACK.line, 1);
    const angle = parseFloat(getComputedStyle(picture).rotate);
    const leaves = loader.land();
    const { head } = ends(path);
    // The way that is left is the way the turned line had left.
    const turned = (((head / LOADER_TRACK.round) % 1) + 1) % 1;
    expect(Math.abs(turned - ((((-angle / 360) % 1) + 1) % 1))).toBeLessThan(0.02);
    expect(leaves).toBeGreaterThan(0);
    expect(leaves).toBeLessThan(720);
    let last = head;
    while (picture.dataset.loaderLine === "move") {
      const now = ends(path);
      expect(now.head - now.tail).toBeCloseTo(LOADER_TRACK.line, 1);
      expect(now.head).toBeGreaterThanOrEqual(last - 0.01);
      last = now.head;
      await frame();
    }
    expect(picture.dataset.loaderLine).toBe("check");
    expect(path.getAttribute("d")).toBe(LOADER_CHECK);
    expect(path.getAnimations()).toHaveLength(0);
    loader.leave();
    while (picture.dataset.loaderLine) await frame();
  });

  it("draws nothing from a script while it waits", async () => {
    const picture = svg();
    const loader = attachLoaderLine(picture);
    detach = () => loader.destroy();
    loader.spin();
    await sleep(800);
    const asked = vi.spyOn(window, "requestAnimationFrame");
    const changes: MutationRecord[] = [];
    const watch = new MutationObserver((records) => changes.push(...records));
    watch.observe(picture, { attributes: true, subtree: true });
    await sleep(300);
    watch.disconnect();
    expect(asked).not.toHaveBeenCalled();
    expect(changes).toHaveLength(0);
  });
});
