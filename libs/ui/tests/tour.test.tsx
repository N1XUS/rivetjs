// DOM-target suite (happy-dom): what an app can put into the note of a `Tour`, and drive from there. Light, note, keys and focus on a
// real browser: `libs/cdk/tests/tour.browser.test.tsx`; steps that are left out: `small-set.test.tsx`.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Tour, useTour } = await import("../src/components/tour/index.ts");
type TourStep = import("../src/components/tour/index.ts").TourStep;

Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
Element.prototype.getBoundingClientRect = function (this: Element) {
  return { left: 10, top: 10, width: 80, height: 40, right: 90, bottom: 50, x: 10, y: 10, toJSON() {} } as DOMRect;
};

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const part = (name: string) => q(`[data-slot=tour-${name}]`);
let undo = () => {};
afterEach(() => undo());

type Props = Partial<Parameters<typeof Tour>[0]>;
const open = async (steps: readonly TourStep[], props: Props = {}) => {
  const isOpen = signal(false);
  const r = render(() => (
    <main>
      <b id="one" />
      <b id="two" />
      <b id="three" />
      <Tour {...props} steps={steps} isOpen={isOpen} />
    </main>
  ));
  undo = () => r.unmount();
  isOpen.set(true);
  await wait();
  return isOpen;
};

test("a step brings markup, and only what it has is there", async () => {
  const made: string[] = [];
  await open([
    { target: "#one", title: "Words", text: "Only words" },
    {
      target: "#two",
      title: () => <em id="em">Marked</em>,
      children: (tour) => {
        made.push("picture");
        return <i id="picture">{`${tour.index() + 1} of ${tour.count()}`}</i>;
      },
    },
    { target: "#three", title: "Words again", text: <u id="u">Underlined</u> },
  ]);
  assert.deepEqual([made.length, part("content"), part("text")!.textContent], [0, null, "Only words"]);
  part("next")!.click();
  await wait();
  assert.equal(part("title")!.querySelector("#em")?.textContent, "Marked");
  assert.equal(q("#picture")?.textContent, "2 of 3");
  assert.equal(part("text"), null);
  assert.equal(part("note")!.hasAttribute("aria-describedby"), false);
  part("next")!.click();
  await wait();
  assert.match(part("title")!.textContent!, /Words again/);
  assert.equal(part("text")!.querySelector("u")?.textContent, "Underlined");
  assert.equal(part("content"), null);
  assert.equal(part("note")!.hasAttribute("aria-describedby"), true);
});

test("the note is laid out anew, and useTour() drives it from anywhere inside", async () => {
  const ends: string[] = [];
  const Where = () => {
    const tour = useTour();
    return (
      <p id="where">
        {`${tour.index()}/${tour.count()} ${tour.isFirst()} ${tour.isLast()}`}
        <button id="on" onClick={tour.next} />
        <button id="off" onClick={tour.close} />
      </p>
    );
  };
  const isOpen = await open(
    [
      { target: "#one", title: "One" },
      { target: "#two", title: "Two" },
    ],
    {
      onEnd: (reason) => ends.push(reason),
      children: (tour) => (
        <>
          <Where />
          <Tour.Title />
          <strong id="name">{() => tour.step().title as string}</strong>
        </>
      ),
    },
  );
  assert.deepEqual([part("next"), part("close"), part("dots")], [null, null, null]);
  // Without a Next the note has the focus.
  assert.equal(document.activeElement?.getAttribute("data-slot"), "tour-note");
  assert.match(q("#where")!.textContent!, /0\/2 true false/);
  q("#on")!.click();
  await wait();
  assert.match(q("#where")!.textContent!, /1\/2 false true/);
  assert.equal(q("#name")!.textContent, "Two");
  q("#off")!.click();
  await wait();
  assert.deepEqual([isOpen(), ends], [false, ["closed"]]);
});

test("attributes and ref of the app are on the note, the words come from labels, and the parts take handlers", async () => {
  const seen: unknown[] = [];
  let given: HTMLElement | undefined;
  await open(
    [
      { target: "#one", title: "One" },
      { target: "#two", title: "Two" },
    ],
    {
      id: "note",
      class: "mine",
      style: { width: "300px" },
      ref: (element: HTMLElement) => void (given = element),
      labels: { next: "Далі", done: "Готово", close: "Закрити", step: (at, of) => `Крок ${at} з ${of}` },
      children: () => (
        <>
          <Tour.Step />
          <Tour.Actions>
            <Tour.Next onPress={() => seen.push("next")} />
          </Tour.Actions>
          <Tour.Close />
        </>
      ),
    },
  );
  const note = part("note")!;
  assert.deepEqual([note.id, note.classList.contains("mine"), note.style.width, given === note], ["note", true, "300px", true]);
  assert.equal(note.getAttribute("role"), "dialog");
  assert.match(note.textContent!, /Крок 1 з 2/);
  assert.equal(part("next")!.textContent, "Далі");
  assert.equal(part("close")!.getAttribute("aria-label"), "Закрити");
  part("next")!.click();
  await wait();
  assert.deepEqual([part("next")!.textContent, seen], ["Готово", ["next"]]);
});

test("a part outside says so", () => {
  assert.throws(() => render(() => <Tour.Next />), /Tour\.Next outside Tour/);
});
