// OrderTracker in the DOM (happy-dom, no layout): the stops follow the steps of the app.
import { signal } from "@rivetjs/reactivity";
import assert from "node:assert/strict";
import { test } from "vitest";

import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const { flush, render } = await import("@rivetjs/runtime/testing");
const { OrderTracker } = await import("../src/components/order-tracker/index.ts");

const stepsOf = (...labels: string[]) => labels.map((label) => ({ id: label.toLowerCase(), label }));

test("order tracker: one more step moves the stops that were there", async () => {
  const steps = signal(stepsOf("Packed", "Sent", "Home"));
  const r = render(() => <OrderTracker steps={steps()} step="sent" title="Sent" timeZone="Europe/Berlin" locale="en-GB" />);
  const places = () =>
    [...(r.container as Element).querySelectorAll<HTMLElement>("[data-order-stop]")].map((stop) => Number(stop.style.getPropertyValue("--at")).toFixed(2));
  assert.deepEqual(places(), ["0.00", "0.50", "1.00"]);
  steps.set(stepsOf("Packed", "Sent", "Nearby", "Late", "Home"));
  await flush();
  assert.deepEqual(places(), ["0.00", "0.25", "0.50", "0.75", "1.00"]);
  r.unmount();
});
