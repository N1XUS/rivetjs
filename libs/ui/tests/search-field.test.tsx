// `SearchField`: what Rivet adds (`isPending`, `isAnimated`). The field itself is tested in cdk.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { I18nProvider } = await import("@rivetjs/cdk/i18n-provider");
const { SearchField } = await import("../src/components/search-field/index.ts");

const root = (container: ParentNode) => container.querySelector<HTMLElement>('[data-slot="search-field"]')!;

test("isPending follows the app", async () => {
  const isBusy = signal(false);
  const { container } = render(() => <SearchField label="Stop" isPending={isBusy()} />);
  const field = root(container as unknown as ParentNode);
  assert.equal(field.hasAttribute("data-pending"), false);
  isBusy.set(true);
  await flush();
  assert.equal(field.getAttribute("data-pending"), "true");
  isBusy.set(false);
  await flush();
  assert.equal(field.hasAttribute("data-pending"), false);
});

test("isAnimated={false} is said to the styles, the default markup says nothing", () => {
  const { container } = render(() => (
    <>
      <SearchField label="Stop" />
      <SearchField isAnimated={false} label="Stop" />
    </>
  ));
  const marks = [...(container as unknown as ParentNode).querySelectorAll('[data-slot="search-field"]')].map((field) => field.getAttribute("data-animated"));
  assert.deepEqual(marks, [null, "false"]);
});

test("the clear button says what it clears, in the language of the reader, unless the app names it", () => {
  const { container } = render(() => (
    <>
      <SearchField label="Stop" defaultValue="Harbour" />
      <I18nProvider locale="de-DE">
        <SearchField label="Halt" defaultValue="Hafen" />
      </I18nProvider>
      <SearchField defaultValue="Harbour">
        <SearchField.Group>
          <SearchField.Input aria-label="Stop" />
          <SearchField.ClearButton aria-label="Forget the stop" />
        </SearchField.Group>
      </SearchField>
    </>
  ));
  const names = [...(container as unknown as ParentNode).querySelectorAll('[data-slot="search-field-clear-button"]')].map((button) =>
    button.getAttribute("aria-label"),
  );
  assert.deepEqual(names, ["Clear search", "Suche zurücksetzen", "Forget the stop"]);
});
