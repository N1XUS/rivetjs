// `assert-nodes.ts` (part of `node-env.ts`): a DOM node in a failing comparison is described, not inspected.
import { test } from "vitest";
import assert from "node:assert/strict";
import loose from "node:assert";
import { Window } from "happy-dom";

const { document } = new Window();
document.body.innerHTML = `<button id="save">Save</button><p>${"long ".repeat(200)}</p>`;
const button = document.querySelector("button");
const paragraph = document.querySelector("p");

const messageOf = (run: () => void): string => {
  try {
    run();
  } catch (error) {
    assert.equal((error as Error).name, "AssertionError");
    return (error as Error).message;
  }
  throw new Error("did not fail");
};

test("a node that should not be there: its markup, cut short", () => {
  assert.match(
    messageOf(() => assert.equal(button, null)),
    /actual: {3}<button id="save">Save<\/button>\nexpected: null/,
  );
  assert.match(
    messageOf(() => assert.strictEqual(null, button, "still open")),
    /^still open\n/,
  );
  assert.match(
    messageOf(() => loose.equal(button, undefined)),
    /<button/,
  );
  assert.match(
    messageOf(() => assert.notEqual(button, button)),
    /<button/,
  );
  assert.ok(messageOf(() => assert.equal(paragraph, button)).length < 500);
});

test("what passes still passes, and other values keep Node's message", () => {
  assert.equal(button, document.getElementById("save"));
  assert.notEqual(button, null);
  loose.equal(document.querySelector("nav"), undefined);
  assert.match(
    messageOf(() => assert.equal(1, 2)),
    /1 !== 2/,
  );
  const own = new TypeError("mine");
  assert.throws(() => assert.equal(button, null, own), own);
});
