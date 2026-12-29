// `@rivetjs/cdk/search-field/motion`: a search that is cleared. Real Chromium.
import { afterEach, describe, expect, it } from "vitest";
import { signal, type Signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { Input } from "../input/index.tsx";
import { Label } from "../label/index.tsx";
import { SearchField, type SearchFieldProps } from "../search-field/index.tsx";
import { moveClearedSearch } from "../search-field/motion.ts";

afterEach(cleanup);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const $ = <E extends HTMLElement>(selector: string) => document.querySelector<E>(selector)!;
const field = () => $<HTMLInputElement>("[data-test=field]");
const twin = () => $<HTMLInputElement>("input[inert]");

async function show(props: SearchFieldProps = {}): Promise<void> {
  render(() => (
    <SearchField motion={moveClearedSearch} {...props}>
      <Label>Stop</Label>
      <div style={{ position: "relative", width: "240px", background: "#eee" }}>
        <Input
          data-test="field"
          style={{ width: "200px", padding: "7px 11px", border: "0", font: "17px/20px Georgia", "letter-spacing": ".5px" }}
          name="stop"
        />
        <Button>x</Button>
      </div>
    </SearchField>
  ));
  await flush();
}

const clear = async (): Promise<void> => {
  $("button").click();
  await flush();
  await wait(0);
};

describe("a search that is cleared", () => {
  it("is empty at once, and a picture of the old words leaves from their place towards the start", async () => {
    await show({ defaultValue: "Riva" });
    await clear();
    expect(field().value).toBe("");
    expect(field().hasAttribute("data-cleared")).toBe(true);
    expect(twin().value).toBe("Riva");
    const [a, b] = [field().getBoundingClientRect(), twin().getBoundingClientRect()];
    expect(Math.abs(b.top - a.top) + Math.abs(b.width - a.width)).toBeLessThan(0.02);
    expect(b.left - a.left).toBeLessThanOrEqual(0.02);
    await wait(60);
    expect(twin().getBoundingClientRect().left - a.left).toBeLessThan(-3);
    await wait(700);
    expect(twin()).toBe(null);
    expect(field().hasAttribute("data-cleared")).toBe(false);
  });

  it("is a picture and nothing else", async () => {
    await show({ defaultValue: "Riva" });
    await clear();
    const { name, id, tabIndex } = twin();
    expect({ name, id, tabIndex }).toEqual({ name: "", id: "", tabIndex: -1 });
    expect(twin().getAttribute("aria-hidden")).toBe("true");
    expect(getComputedStyle(twin()).fontFamily).toBe("Georgia");
  });

  it("goes towards the other side in a right-to-left page", async () => {
    document.documentElement.dir = "rtl";
    try {
      await show({ defaultValue: "Riva" });
      await clear();
      await wait(60);
      expect(twin().getBoundingClientRect().left - field().getBoundingClientRect().left).toBeGreaterThan(3);
    } finally {
      document.documentElement.dir = "";
    }
  });

  it("Escape does the same", async () => {
    await show({ defaultValue: "Riva" });
    field().focus();
    field().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await flush();
    await wait(0);
    expect(field().value).toBe("");
    expect(twin().value).toBe("Riva");
  });

  it("ends when a letter is typed", async () => {
    await show({ defaultValue: "Riva" });
    await clear();
    field().value = "T";
    field().dispatchEvent(new Event("input", { bubbles: true }));
    expect(twin()).toBe(null);
    expect(field().hasAttribute("data-cleared")).toBe(false);
  });

  it("stands still when the app keeps the text", async () => {
    await show({ value: "Riva" });
    await clear();
    await wait(80);
    expect(field().value).toBe("Riva");
    expect(twin()).toBe(null);
  });

  it("follows a signal of the app", async () => {
    const stop: Signal<string> = signal("Riva");
    await show({ value: stop });
    await clear();
    expect(stop()).toBe("");
    expect(twin().value).toBe("Riva");
  });

  it("leaves the markup of a field without `motion` alone", async () => {
    await show({ defaultValue: "Riva", motion: undefined });
    await clear();
    expect(field().value).toBe("");
    expect(twin()).toBe(null);
  });
});
