// The dot of a radio group on its way to the new choice (`radio-group/motion`), and a switch pulled with the finger (`switch/drag`).
import { afterEach, expect, test, vi } from "vitest";
import { moveRadio } from "../radio-group/motion.ts";
import { attachSwitchDrag } from "../switch/drag.ts";

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

afterEach(() => document.body.replaceChildren());

function group(style: string, extra = "") {
  const element = document.createElement("div");
  element.setAttribute("role", "radiogroup");
  element.style.cssText = `position:relative;width:300px;${style}`;
  element.innerHTML = ["a", "b", "c"]
    .map(
      (value, i) =>
        `<label ${i === 0 ? "data-selected" : ""} ${extra} style="display:block;width:100px;height:40px"><input type="radio" value="${value}" hidden>
         <span style="display:block;width:20px;height:20px;overflow:hidden"><i data-radio-dot style="display:block;width:20px;height:20px"></i></span></label>`,
    )
    .join("");
  document.body.append(element);
  const dots = [...element.querySelectorAll<HTMLElement>("[data-radio-dot]")];
  return { element, dots, labels: [...element.querySelectorAll("label")] };
}

/** The place an animation ends or starts at. */
const frames = (dot: HTMLElement) =>
  (dot.getAnimations().find((animation) => animation instanceof Animation && !(animation instanceof CSSTransition))!.effect as KeyframeEffect)
    .getKeyframes()
    .map((frame) => String(frame.translate));

test("the dot leaves towards the new choice and comes in from the old one: column, row, right to left", () => {
  const column = group("");
  moveRadio(column.element, "c");
  expect(column.dots.map((dot) => dot.dataset.radioDot)).toEqual(["out", "", "in"]);
  expect(frames(column.dots[0]!)[1]).toBe("0px 22px");
  expect(frames(column.dots[2]!)[0]).toBe("0px -22px");

  const row = group("display:flex");
  moveRadio(row.element, "b");
  expect(frames(row.dots[0]!)[1]).toBe("22px");
  const back = group("display:flex;direction:rtl");
  moveRadio(back.element, "b");
  expect(frames(back.dots[0]!)[1]).toBe("-22px");
});

test("in several rows it goes the straight way to the other circle", () => {
  const { element, dots } = group("display:flex;flex-wrap:wrap;width:200px");
  element.querySelectorAll("label")[0]!.removeAttribute("data-selected");
  element.querySelectorAll("label")[1]!.setAttribute("data-selected", "");
  moveRadio(element, "c");
  const [x, y] = frames(dots[1]!)[1]!.split(" ").map(parseFloat);
  expect(x).toBeLessThan(-19);
  expect(y).toBeGreaterThan(7);
  expect(Math.hypot(x!, y!)).toBeCloseTo(22, 1);
});

test("the dot carries the colour of the circle it left, also when it turns round halfway", async () => {
  const { element, dots, labels } = group("");
  dots[0]!.parentElement!.style.background = "rgb(0, 128, 0)";
  dots[1]!.parentElement!.style.background = "rgb(200, 200, 200)";
  const circle = dots[0]!.parentElement!.offsetWidth;
  Object.assign(dots[0]!.style, { background: "rgb(20, 20, 20)", width: "10px", scale: "0.5" });
  moveRadio(element, "b");
  expect(dots.map((dot) => dot.style.getPropertyValue("--radio-dot-fill"))).toEqual(["rgb(0, 128, 0)", "rgb(0, 128, 0)", ""]);
  const read = (name: string) => dots.slice(0, 2).map((dot) => dot.style.getPropertyValue(name));
  expect(read("--radio-dot-color")).toEqual(["rgb(20, 20, 20)", "rgb(20, 20, 20)"]);
  expect(read("--radio-dot-edge")).toEqual(["2.5px", "2.5px"]);
  expect(read("--radio-dot-rim")).toEqual([`${(circle - 10) / 2}px`, `${(circle - 10) / 2}px`]);
  // The circle it comes into may have the app's chosen colour at once: around the dot it still looks empty.
  expect(dots.map((dot) => dot.style.getPropertyValue("--radio-dot-ground"))).toEqual(["", "rgb(200, 200, 200)", ""]);
  labels[0]!.removeAttribute("data-selected");
  labels[1]!.setAttribute("data-selected", "");
  await wait(60);
  moveRadio(element, "c");
  expect(dots[2]!.style.getPropertyValue("--radio-dot-fill")).toBe("rgb(0, 128, 0)");
  await wait(350);
  expect(dots.map((dot) => dot.style.getPropertyValue("--radio-dot-fill"))).toEqual(["", "", ""]);
});

test("nothing is left on the marks after it", async () => {
  const { element, dots } = group("");
  moveRadio(element, "b");
  await wait(350);
  await nextFrame();
  await nextFrame();
  expect(dots.map((dot) => dot.dataset.radioDot)).toEqual(["", "", ""]);
  expect(dots.flatMap((dot) => dot.getAnimations())).toEqual([]);
});

test("the frame goes from card to card, a second choice takes it over on the way", async () => {
  const { element, labels } = group("", 'data-radio-card=""');
  moveRadio(element, "b", { ring: "ring" });
  const ring = element.querySelector<HTMLElement>("[data-radio-ring]")!;
  ring.style.cssText += ";position:absolute;top:0;left:0";
  expect(ring.className).toBe("ring");
  await wait(90);
  const halfway = ring.getBoundingClientRect().top - element.getBoundingClientRect().top;
  expect(halfway).toBeGreaterThan(2);
  labels[0]!.removeAttribute("data-selected");
  labels[1]!.setAttribute("data-selected", "");
  moveRadio(element, "a", { ring: "ring" });
  expect(element.querySelectorAll("[data-radio-ring]").length).toBe(1);
  const turned = ring.getBoundingClientRect().top - element.getBoundingClientRect().top;
  expect(Math.abs(turned - halfway)).toBeLessThan(8);
  expect(labels.map((label) => label.dataset.radioCard)).toEqual(["in", "out", ""]);
  await wait(400);
  await vi.waitFor(() => expect(element.querySelector("[data-radio-ring]")).toBeNull(), { timeout: 3000 });
  expect(labels.map((label) => label.dataset.radioCard)).toEqual(["", "", ""]);
});

test("the radios of a group inside the group are not touched", () => {
  const { element, dots } = group("");
  const inner = group("");
  element.querySelectorAll("label")[2]!.append(inner.element);
  inner.element.querySelector("input[value=a]")!.setAttribute("value", "b");
  moveRadio(element, "b");
  expect(dots[1]!.dataset.radioDot).toBe("in");
  expect(inner.dots.map((dot) => dot.dataset.radioDot)).toEqual(["", "", ""]);
});

function switchOn(direction = "ltr") {
  const label = document.createElement("label");
  label.dir = direction;
  label.style.cssText = "display:flex;width:300px;touch-action:none";
  label.innerHTML = `<input type="checkbox" style="position:absolute;opacity:0"><span data-track style="position:relative;display:flex;width:52px;height:28px"><span data-thumb style="width:28px;height:24px"></span></span><b>Words</b>`;
  document.body.append(label);
  const input = label.querySelector("input")!;
  const track = label.querySelector<HTMLElement>("[data-track]")!;
  const thumb = label.querySelector<HTMLElement>("[data-thumb]")!;
  const said: boolean[] = [];
  attachSwitchDrag(label, {
    parts: () => ({ track, thumb }),
    isSelected: () => input.checked,
    onChange(isSelected) {
      said.push(isSelected);
      input.checked = isSelected;
    },
  });
  const place = track.getBoundingClientRect();
  const y = place.top + 14;
  const send = (type: string, x: number, target: EventTarget = track) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: 1,
        isPrimary: true,
        pointerType: "touch",
        button: 0,
        buttons: 1,
        clientX: x,
        clientY: y,
      }),
    );
  return { label, input, track, said, place, send };
}

test("the thumb is where the finger is, and what is past the middle counts", async () => {
  const { track, said, place, send } = switchOn();
  const x = place.left + 14;
  send("pointerdown", x);
  for (let i = 1; i <= 9; i++) {
    send("pointermove", x + i * 2, window);
    await nextFrame();
  }
  expect(track.dataset.at).toBe("on");
  expect(Number(track.style.getPropertyValue("--switch-at"))).toBeGreaterThan(0.5);
  await wait(120);
  send("pointerup", x + 18, window);
  expect(said).toEqual([true]);
  expect(track.dataset.at).toBeUndefined();
  // On from there, not from an end
  expect(Number(track.style.getPropertyValue("--switch-at"))).toBeGreaterThan(0.5);
  await wait(700);
  expect(track.hasAttribute("style") && track.style.getPropertyValue("--switch-at")).toBe("");
});

test("pulled a little and put back it stays as it was", async () => {
  const { said, place, send } = switchOn();
  const x = place.left + 14;
  send("pointerdown", x);
  for (const by of [6, 12, 16, 10, 5, 2]) {
    send("pointermove", x + by, window);
    await wait(40);
  }
  await wait(120);
  send("pointerup", x + 2, window);
  expect(said).toEqual([]);
});

test("right to left on is on the left", async () => {
  const { said, place, send } = switchOn("rtl");
  const x = place.right - 14;
  send("pointerdown", x);
  for (let i = 1; i <= 11; i++) {
    send("pointermove", x - i * 2, window);
    await nextFrame();
  }
  await wait(120);
  send("pointerup", x - 22, window);
  expect(said).toEqual([true]);
});

test("a pull that starts on the words does nothing", async () => {
  const { label, track, said, place, send } = switchOn();
  const x = place.right + 40;
  send("pointerdown", x, label.querySelector("b")!);
  for (let i = 1; i <= 9; i++) send("pointermove", x + i * 3, window);
  expect(track.dataset.at).toBeUndefined();
  send("pointerup", x + 27, window);
  expect(said).toEqual([]);
});

test("let go, the thumb goes on from under the finger with its speed and never past its end", async () => {
  const { input, track, place, send } = switchOn();
  const thumb = track.querySelector<HTMLElement>("[data-thumb]")!;
  // The stylesheet: 24 px, gap 2.
  const draw = () => (thumb.style.marginLeft = `${2 + 20 * Number(track.style.getPropertyValue("--switch-at") || Number(input.checked))}px`);
  new MutationObserver(draw).observe(track, { attributes: true });
  draw();
  const x = place.left + 14;
  send("pointerdown", x);
  for (let i = 1; i <= 6; i++) {
    send("pointermove", x + i * 3, window);
    await nextFrame();
  }
  const held = thumb.getBoundingClientRect().left;
  input.addEventListener("change", draw);
  send("pointerup", x + 18, window);
  expect(input.checked).toBe(true);
  draw();
  expect(track.dataset.released).toBe("");
  const lefts: number[] = [];
  const rights: number[] = [];
  for (let i = 0; i < 60 && track.dataset.released === ""; i++) {
    await nextFrame();
    draw();
    const box = thumb.getBoundingClientRect();
    lefts.push(box.left);
    rights.push(box.right);
  }
  expect(Math.max(...rights)).toBeLessThanOrEqual(place.right - 2 + 0.1);
  expect(held).toBeGreaterThan(place.left + 4);
  // It goes on, never back, and is there at the end.
  expect(Math.min(...lefts)).toBeGreaterThanOrEqual(held - 0.1);
  expect(lefts.at(-1)).toBeCloseTo(place.left + 22, 0);
  expect(thumb.style.transform).toBe("");
  expect(track.style.getPropertyValue("--switch-at")).toBe("");
  expect(track.dataset.released).toBeUndefined();
});

test("turned again on its way, the switch gives the place back to the stylesheet at once", async () => {
  const { input, track, place, send } = switchOn();
  const x = place.left + 14;
  send("pointerdown", x);
  send("pointermove", x + 8, window);
  await nextFrame();
  send("pointermove", x + 14, window);
  await nextFrame();
  send("pointerup", x + 14, window);
  expect(input.checked).toBe(true);
  await nextFrame();
  expect(track.style.getPropertyValue("--switch-at")).not.toBe("");
  input.click();
  expect(input.checked).toBe(false);
  expect(track.style.getPropertyValue("--switch-at")).toBe("");
  expect(track.dataset.released).toBeUndefined();
});
