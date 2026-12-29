// Server suite: `CardDeck` arrives as a pile of three, with the first card open to a screen reader and the others closed.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { CardDeck } from "../src/components/card-deck/index.ts";

const RECIPES = ["Soup", "Pasta", "Curry", "Salad"].map((name) => ({ id: name.toLowerCase(), name }));

const deck = (swiped: { key: string; direction: "left" | "right" }[] = []) =>
  renderToString(() => (
    <CardDeck
      class="mine"
      items={RECIPES}
      textValue={(recipe) => recipe.name}
      defaultSwiped={swiped}
      renderEmptyState={() => <p>That was all</p>}
      renderActions={() => (
        <CardDeck.Actions>
          <CardDeck.Action action="left" aria-label="Skip" />
          <CardDeck.Action action="undo" aria-label="Undo" />
        </CardDeck.Actions>
      )}
    >
      {(recipe) => <CardDeck.Card>{recipe().name}</CardDeck.Card>}
    </CardDeck>
  ));
const placesOf = (html: string) => [...html.matchAll(/<div[^>]*data-deck-card[^>]*>/g)].map(([tag]) => tag);

test("card deck SSR: three cards, only the first one is not inert", async () => {
  const html = await deck();
  const places = placesOf(html);
  assert.equal(places.length, 3);
  assert.match(html, /class="card-deck mine"/);
  assert.match(places[0]!, /data-top/);
  assert.match(places[0]!, /aria-label="Soup"/);
  assert.doesNotMatch(places[0]!, / inert/);
  assert.match(places[1]!, / inert/);
  assert.match(places[1]!, /--card-deck-place:\s?1/);
  assert.doesNotMatch(html, /Salad|That was all/);
  assert.match(html, /role="status"[^>]*>Soup, 1 of 4</);
  assert.match(html, /<button[^>]*aria-label="Undo"[^>]*aria-disabled="true"/);
  assert.doesNotMatch(html, /<button[^>]*aria-label="Skip"[^>]*aria-disabled/);
});

test("card deck SSR: cards that are gone are not in the page", async () => {
  const html = await deck([
    { key: "soup", direction: "left" },
    { key: "pasta", direction: "right" },
  ]);
  assert.equal(placesOf(html).length, 2);
  assert.doesNotMatch(html, />Soup|>Pasta/);
  assert.match(html, />Curry, 3 of 4</);
  assert.doesNotMatch(html, /aria-label="Undo"[^>]*aria-disabled/);
});

test("card deck SSR: empty", async () => {
  const html = await deck(RECIPES.map(({ id }) => ({ key: id, direction: "left" as const })));
  assert.equal(placesOf(html).length, 0);
  assert.match(html, /That was all/);
  assert.match(html, /No cards left/);
});
