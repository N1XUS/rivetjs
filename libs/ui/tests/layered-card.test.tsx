// DOM suite: the hook and Close in the bar, a title with buttons of the app, words, handlers. No layout here: where the card goes is
// covered by libs/cdk/tests/layered-card.browser.test.tsx.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
(globalThis as unknown as { CSS: unknown }).CSS ??= { supports: () => true };
// Without a distance between low and full every place is both.
Object.defineProperty((window as unknown as { HTMLElement: typeof HTMLElement }).HTMLElement.prototype, "offsetTop", { configurable: true, get: () => 500 });
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { LayeredCard, useLayeredCard } = await import("../src/components/layered-card/index.ts");

afterEach(() => vi.useRealTimers());

const settle = async () => {
  for (let i = 0; i < 4; i++) await flush();
};
const positionOf = (container: ParentNode) => container.querySelector<HTMLElement>("[data-layered-card]")!.dataset.position;
const ShowAll = () => {
  const card = useLayeredCard();
  return (
    <button id="all" onClick={() => card.go(card.position() === "full" ? "rest" : "full")}>
      {card.position()}
    </button>
  );
};

test("layered card: a component in the bar and in the card moves it with useLayeredCard", async () => {
  const seen: string[] = [];
  const r = render(() => (
    <LayeredCard bar={() => <ShowAll />} onPositionChange={(next) => (seen.push(next), next !== "back")}>
      <LayeredCard.Back>
        <LayeredCard.Close />
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Days</LayeredCard.Title>
      </LayeredCard.Card>
    </LayeredCard>
  ));
  const all = r.container.querySelector<HTMLElement>("#all")!;
  assert.equal(all.textContent, "rest");
  all.click();
  await settle();
  assert.deepEqual([positionOf(r.container), all.textContent, seen], ["full", "full", ["full"]]);
  all.click();
  await settle();
  assert.deepEqual([positionOf(r.container), all.textContent], ["rest", "rest"]);
  assert.throws(() => render(() => <ShowAll />), /useLayeredCard\(\) outside LayeredCard/);
});

test("layered card: go() does not move what the app keeps", async () => {
  const position = signal<"rest" | "full" | "back">("rest");
  const r = render(() => (
    <LayeredCard position={position()} bar={() => <ShowAll />}>
      <LayeredCard.Back>picture</LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Days</LayeredCard.Title>
      </LayeredCard.Card>
    </LayeredCard>
  ));
  r.container.querySelector<HTMLElement>("#all")!.click();
  await settle();
  assert.equal(positionOf(r.container), "rest");
});

test("layered card: a title of the app keeps the heading, the trigger and the buttons beside it apart", async () => {
  const seen: string[] = [];
  const r = render(() => (
    <LayeredCard labels={{ show: "Karte zeigen" }}>
      <LayeredCard.Back>
        <LayeredCard.Close />
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title level={3}>
          {(card) => (
            <>
              <LayeredCard.Trigger onClick={() => seen.push("trigger")}>Days, {card.position()}</LayeredCard.Trigger>
              <button id="edit" onClick={() => seen.push("edit")}>
                Edit
              </button>
            </>
          )}
        </LayeredCard.Title>
      </LayeredCard.Card>
    </LayeredCard>
  ));
  const heading = r.container.querySelector("h2")!;
  assert.equal(heading.getAttribute("aria-level"), "3");
  assert.equal(heading.textContent, "Days, rest");
  assert.equal(heading.querySelectorAll("button").length, 1);
  r.container.querySelector<HTMLElement>("#edit")!.click();
  await settle();
  assert.equal(positionOf(r.container), "rest");
  heading.querySelector("button")!.click();
  await settle();
  assert.deepEqual([positionOf(r.container), heading.textContent, seen], ["full", "Days, full", ["edit", "trigger"]]);
  assert.equal(r.container.querySelector("[data-layer-close]")!.getAttribute("aria-label"), "Karte zeigen");
});

test("layered card: own ring, ref, a click that is refused", async () => {
  let root: HTMLElement | undefined;
  const r = render(() => (
    <LayeredCard ref={(element: HTMLElement) => void (root = element)} indicator={<b>drop</b>} onRefresh={() => {}}>
      <LayeredCard.Back>picture</LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>{() => <LayeredCard.Trigger onClick={(event) => event.preventDefault()}>{() => "Days"}</LayeredCard.Trigger>}</LayeredCard.Title>
      </LayeredCard.Card>
    </LayeredCard>
  ));
  assert.ok(root?.matches("[data-layered-card]"));
  const ring = r.container.querySelector("[data-layer-ring]")!;
  assert.deepEqual([ring.textContent, ring.querySelectorAll("svg").length], ["drop", 0]);
  const trigger = r.container.querySelector<HTMLElement>("[data-layer-trigger]")!;
  assert.equal(trigger.innerHTML.replace(/<!--.*?-->/g, ""), "Days");
  trigger.click();
  await settle();
  assert.equal(positionOf(r.container), "rest");
});
