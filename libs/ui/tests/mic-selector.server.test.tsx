// SSR: MicSelector is complete markup before any script: names, state, no open popover, no waveform without a level.
import { expect, test } from "vitest";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { MicSelector } from "../src/components/mic-selector/index.ts";

const DEVICES = [
  { id: "built-in", label: "MacBook Pro Microphone", isDefault: true, kind: "built-in" as const, groupId: "1" },
  { id: "usb", label: "Yeti Nano", isDefault: false, kind: "external" as const, groupId: "2" },
];

test("split: a mute button and a picker, named and closed", async () => {
  const html = await renderToString(() => <MicSelector class="mine" />);
  expect(html).toContain("mic-selector mic-selector--split mine");
  expect(html).toContain('role="group"');
  expect(html).toContain('aria-label="Mute microphone"');
  expect(html).toContain('aria-label="Microphone: System default"');
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('data-status="prompt"');
  expect(html).not.toContain("waveform");
  expect(html).not.toContain("listbox");
});

test("select and icon have no mute button", async () => {
  for (const variant of ["select", "icon"] as const) {
    const html = await renderToString(() => <MicSelector variant={variant} devices={DEVICES} defaultDeviceId="usb" />);
    expect(html).toContain(`mic-selector--${variant}`);
    expect(html).toContain('aria-label="Microphone: Yeti Nano"');
    expect(html).not.toContain("mic-selector-mute-button");
  }
});

test("a device that is not in the list says so on the trigger", async () => {
  const html = await renderToString(() => <MicSelector devices={DEVICES} deviceId="gone" />);
  expect(html).toContain('aria-label="Microphone: Microphone, disconnected"');
  expect(html).toContain('data-status="unavailable"');
});

test("muted, disabled and own words", async () => {
  const html = await renderToString(() => <MicSelector defaultMuted isDisabled labels={{ unmute: "Ton an", microphone: "Mikrofon" }} />);
  expect(html).toContain('data-muted="true"');
  expect(html).toContain('data-disabled="true"');
  expect(html).toContain('aria-label="Ton an"');
  expect(html).toContain('aria-label="Mikrofon: System default"');
});
