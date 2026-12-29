// `CollapsibleHeader`: another heading, refs, the app's attributes. Folding is covered by libs/cdk/tests/collapsible-header.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
(globalThis as unknown as { CSS: unknown }).CSS ??= { supports: () => true };
const { render, flush } = await import("@rivetjs/runtime/testing");
const { CollapsibleHeader } = await import("../src/components/collapsible-header/index.ts");

test("collapsible header: the title as another heading keeps its class, its hook for the script and its text", async () => {
  const name = signal("Inbox");
  let heading: HTMLElement | undefined;
  let root: HTMLElement | undefined;
  const r = render(() => (
    <CollapsibleHeader ref={(element) => (root = element)}>
      <CollapsibleHeader.Title class="mine" id="name" ref={(element) => (heading = element)} render={(props) => <h2 {...props} />}>
        {name()}
      </CollapsibleHeader.Title>
    </CollapsibleHeader>
  ));
  await flush();
  assert.equal(root!.dataset["slot"], "collapsible-header");
  assert.deepEqual([heading!.localName, heading!.id, heading!.textContent], ["h2", "name", "Inbox"]);
  assert.equal(heading!.hasAttribute("data-header-title"), true);
  assert.equal(heading!.className, "collapsible-header__title mine");
  name.set("Archive");
  await flush();
  assert.equal(heading!.textContent, "Archive");
  assert.equal((r.container as unknown as HTMLElement).querySelector("h1"), null);
  r.unmount();
});
