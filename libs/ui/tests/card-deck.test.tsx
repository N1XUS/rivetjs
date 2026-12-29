// DOM-target suite (happy-dom): `CardDeck` with content of the app: changed items, an own layout, buttons and counters anywhere.
// Fingers and motion: `libs/cdk/tests/card-deck.browser.test.tsx` and the ui-docs examples.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { CardDeck, useCardDeck } = await import("../src/components/card-deck/index.ts");

// Nothing flies here: a reduced motion page.
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const words = (selector: string) => q(selector)?.textContent?.trim();
interface Recipe {
  id: string;
  name: string;
  price: number;
}
const RECIPES: Recipe[] = ["Soup", "Pasta", "Curry", "Salad"].map((name, i) => ({ id: name.toLowerCase(), name, price: i + 4 }));

let shown: { unmount(): void } | undefined;
afterEach(() => {
  shown?.unmount();
  shown = undefined;
});

test("a new price shows in the card that is there", async () => {
  const items = signal(RECIPES);
  let made = 0;
  shown = render(() => (
    <CardDeck items={items()} textValue={(recipe) => recipe.name}>
      {(recipe) => {
        made++;
        return (
          <CardDeck.Card>
            {recipe().name} <b>{recipe().price}</b>
          </CardDeck.Card>
        );
      }}
    </CardDeck>
  ));
  const card = q("[data-top] [data-deck-face]");
  items.set(items().map((recipe) => ({ ...recipe, name: `${recipe.name}!`, price: 9 })));
  await wait();
  assert.equal(words("[data-top] b"), "9");
  assert.equal(q("[data-top]")!.getAttribute("aria-label"), "Soup!");
  assert.equal(q("[data-top] [data-deck-face]"), card);
  assert.equal(made, 3);
});

test("own layout: a counter of the app over the pile, buttons on the card and in the header", async () => {
  const log: string[] = [];
  const Counter = () => {
    const deck = useCardDeck();
    return (
      <output>
        {deck.position()} of {deck.total()}, {deck.top() ?? "none"}
      </output>
    );
  };
  let root: HTMLElement | undefined;
  shown = render(() => (
    <CardDeck
      items={RECIPES.slice(0, 2)}
      textValue={(recipe) => recipe.name}
      ref={(element: HTMLElement) => (root = element)}
      onSwipe={(key, direction) => log.push(`${key} ${direction}`)}
      onUndo={(key) => log.push(`${key} back`)}
      renderEmptyState={() => "That was all."}
    >
      <header>
        <Counter />
        <CardDeck.Action action="undo" id="undo">
          Undo
        </CardDeck.Action>
      </header>
      <CardDeck.Stack class="pile">
        {(recipe: () => Recipe, card) => (
          <CardDeck.Card data-place={card.place()}>
            {recipe().name}
            <i>{card.isTop() ? "now" : "later"}</i>
            <CardDeck.Action action="right">Save</CardDeck.Action>
            <button type="button" class="skip" onClick={() => card.act("left")}>
              Skip
            </button>
          </CardDeck.Card>
        )}
      </CardDeck.Stack>
    </CardDeck>
  ));
  assert.equal(root, q("[data-slot=card-deck]"));
  assert.equal(q(".pile")!.previousElementSibling!.tagName, "HEADER");
  assert.equal(words("output"), "1 of 2, soup");
  assert.equal(q("#undo")!.getAttribute("aria-disabled"), "true");
  assert.equal(words("[data-key=pasta] i"), "later");
  q("[data-top] [data-action=right]")!.click();
  await wait();
  assert.equal(words("output"), "2 of 2, pasta");
  assert.equal(words("[data-key=pasta] i"), "now");
  q("[data-top] .skip")!.click();
  await wait();
  assert.equal(words("output"), "2 of 2, none");
  assert.equal(words("[data-slot=card-deck-empty]"), "That was all.");
  q("#undo")!.click();
  await wait();
  assert.equal(words("output"), "2 of 2, pasta");
  assert.deepEqual(log, ["soup right", "pasta left", "pasta back"]);
});

test("own button, a press the app refuses, another pile", async () => {
  const isWide = signal(false);
  shown = render(() => (
    <CardDeck items={RECIPES} textValue={(recipe) => recipe.name}>
      {isWide() ? (
        <CardDeck.Stack class="wide">{(recipe: () => Recipe) => <CardDeck.Card>{recipe().name}</CardDeck.Card>}</CardDeck.Stack>
      ) : (
        <CardDeck.Stack class="narrow">{(recipe: () => Recipe) => <CardDeck.Card>{recipe().name}</CardDeck.Card>}</CardDeck.Stack>
      )}
      <CardDeck.Action
        action="left"
        id="own"
        render={(attributes, deck) => (
          <a {...attributes} href="#next">
            Skip {deck.top()}
          </a>
        )}
      />
      <CardDeck.Action action="right" id="refused" onClick={(event) => event.preventDefault()} />
    </CardDeck>
  ));
  assert.equal(words("#own"), "Skip soup");
  assert.equal(q("#own")!.tagName, "A");
  assert.match(q("#own")!.className, /card-deck__action/);
  q("#refused")!.click();
  await wait();
  assert.equal(words("#own"), "Skip soup");
  q("#own")!.click();
  await wait();
  assert.equal(words("#own"), "Skip pasta");
  isWide.set(true);
  await wait();
  q("#own")!.click();
  await wait();
  assert.equal(words(".wide [data-top]"), "Curry");
});

test("a button outside says its name", () => {
  assert.throws(() => render(() => <CardDeck.Action action="left" aria-label="Skip" />), /CardDeck\.Action outside CardDeck/);
});

test("actions of the app follow its signals", async () => {
  const isSaved = signal(false);
  shown = render(() => (
    <CardDeck items={RECIPES} textValue={(recipe) => recipe.name} renderActions={() => (isSaved() ? <b id="after">Saved</b> : <i id="before">Save</i>)}>
      {(recipe) => <CardDeck.Card>{recipe().name}</CardDeck.Card>}
    </CardDeck>
  ));
  assert.equal(words("#before"), "Save");
  isSaved.set(true);
  await wait();
  assert.equal(words("#after"), "Saved");
  assert.equal(q("#before"), null);
});
