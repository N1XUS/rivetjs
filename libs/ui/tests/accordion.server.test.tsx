// Server-target suite: `Accordion` SSR (upstream accordion.ssr.test.tsx: `defaultExpandedKeys` renders `data-slot="accordion"`
// + `data-expanded="true"`). Rivet: one expanded trigger, collapsed panel `hidden`, BEM classes, hideSeparator / surface.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Accordion } from "../index.ts";

const Fixture = (props: { hideSeparator?: boolean; variant?: "default" | "surface" }) => (
  <Accordion data-testid="accordion" defaultExpandedKeys={["faq-1"]} hideSeparator={props.hideSeparator} variant={props.variant}>
    <Accordion.Item id="faq-1">
      <Accordion.Heading>
        <Accordion.Trigger>
          How do I place an order?
          <Accordion.Indicator />
        </Accordion.Trigger>
      </Accordion.Heading>
      <Accordion.Panel>
        <Accordion.Body>Browse our products and proceed to checkout.</Accordion.Body>
      </Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item id="faq-2">
      <Accordion.Heading>
        <Accordion.Trigger>
          Can I modify my order?
          <Accordion.Indicator />
        </Accordion.Trigger>
      </Accordion.Heading>
      <Accordion.Panel>
        <Accordion.Body>Yes, before it ships.</Accordion.Body>
      </Accordion.Panel>
    </Accordion.Item>
  </Accordion>
);

test("accordion SSR: one expanded item (upstream)", async () => {
  const html = await renderToString(() => <Fixture />);
  assert.match(html, /data-slot="accordion"/);
  assert.match(html, /data-expanded="true"/);
  assert.equal(html.match(/aria-expanded="true"/g)!.length, 1);
  assert.equal(html.match(/aria-expanded="false"/g)!.length, 1);
  const panels = html.match(/<div[^>]*data-slot="accordion-panel"[^>]*>/g)!;
  assert.equal(panels.length, 2);
  assert.doesNotMatch(panels[0]!, /\shidden/);
  assert.match(panels[1]!, /\shidden/);
  for (const c of ["accordion__item", "accordion__heading", "accordion__trigger", "accordion__panel", "accordion__body", "accordion__indicator"])
    assert.match(html, new RegExp(c));
  assert.doesNotMatch(html, /data-hide-separator/);
});

test("accordion SSR: hideSeparator + surface variant", async () => {
  const html = await renderToString(() => <Fixture hideSeparator variant="surface" />);
  assert.equal(html.match(/data-hide-separator="true"/g)!.length, 2);
  assert.match(html, /accordion--surface/);
});

/** What the build sets on a call site that it proved static (`libs/compiler/facts-native.ts`). */
const NATIVE = { $native: 1 } as {};

const Native = (props: { extra?: object; itemExtra?: object }) => (
  <Accordion {...NATIVE} {...props.extra} data-x="1">
    {([1, 2, 3, 4, 5, 6] as const).map((level) => (
      <Accordion.Item id={`item-${level}`} isDisabled={level === 2} {...props.itemExtra}>
        <Accordion.Heading level={level} class={`h-${level}`}>
          <Accordion.Trigger class="t">
            Question {level}
            {level === 1 ? <Accordion.Indicator class="i">+</Accordion.Indicator> : <Accordion.Indicator />}
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel class="p">
          <Accordion.Body class="b">Answer {level}</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>
    ))}
  </Accordion>
);

test("accordion native: details with one name, a heading of each level in its summary, no script attributes", async () => {
  const html = await renderToString(() => <Native extra={{ id: "faq", hideSeparator: true }} />);
  assert.match(html, /<div[^>]*data-x="1"[^>]*data-native=""/);
  assert.equal(html.match(/<details[^>]*name="faq-group"/g)!.length, 6);
  assert.equal(html.match(/<details[^>]*data-hide-separator="true"/g)!.length, 6);
  assert.doesNotMatch(html, /aria-expanded|data-expanded|data-rk|\sopen[\s>]/);
  assert.deepEqual(
    [...html.matchAll(/<summary[^>]*>(?:<!--.*?-->)*<(h\d) class="([^"]*)" data-slot="accordion-heading"/g)].map(([, tag, cls]) => `${tag} ${cls}`),
    [1, 2, 3, 4, 5, 6].map((level) => `h${level} accordion__heading h-${level}`),
  );
  // A disabled item cannot be reached with the keyboard, and says so.
  assert.equal(html.match(/<summary[^>]*aria-disabled="true"/g)!.length, 1);
  assert.match(html, /<details[^>]*id="item-2"[^>]*data-disabled="true"[^>]*>.*?<summary[^>]*tabindex="-1"/s);
  // Each panel is named by the trigger of its own item.
  const triggers = [...html.matchAll(/<span[^>]*class="accordion__trigger t"[^>]*id="([^"]+)"/g)].map(([, id]) => id);
  const labels = [...html.matchAll(/role="group"[^>]*aria-labelledby="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(new Set(triggers).size, 6);
  assert.deepEqual(labels, triggers);
  assert.match(html, /<span[^>]*class="accordion__indicator i"[^>]*data-slot="accordion-indicator"[^>]*>(?:<!--.*?-->)*\+/);
});

test("accordion native: several open at once have no name, a disabled root disables every item", async () => {
  const html = await renderToString(() => <Native extra={{ allowsMultipleExpanded: true, isDisabled: true, variant: "surface" }} />);
  assert.doesNotMatch(html, /<details[^>]*\sname=/);
  assert.equal(html.match(/<details[^>]*data-disabled="true"/g)!.length, 6);
  assert.match(html, /class="accordion accordion--surface"[^>]*data-disabled="true"/);
});

test("accordion native: a prop that a browser element cannot follow takes the scripted path", async () => {
  for (const extra of [{ defaultExpandedKeys: ["item-1"] }, { onExpandedChange: () => {} }]) {
    const html = await renderToString(() => <Native extra={extra} />);
    assert.doesNotMatch(html, /<details|\$native|data-native/);
    assert.equal(html.match(/<button[^>]*aria-expanded=/g)!.length, 6);
  }
});
