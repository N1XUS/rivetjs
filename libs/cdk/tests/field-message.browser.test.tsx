// The line below a field that says what is wrong (`@rivetjs/cdk/field-message`), as the `motion` of a `FieldError`.
import { afterEach, describe, expect, it, vi } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { moveFieldMessage } from "../field-message/index.ts";
import { FieldError } from "../form/field-error.tsx";
import { Form } from "../form/index.tsx";
import { Input } from "../input/index.tsx";
import { Label } from "../label/index.tsx";
import { Text } from "../text/index.tsx";
import { TextField } from "../text-field/index.tsx";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const picture = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const top = (selector: string) => $(selector).getBoundingClientRect().top;
const x = (element: Element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).e;
const moving = () => document.getAnimations().filter((animation) => !(animation instanceof CSSTransition));

const CSS_TEXT = `
  * { box-sizing: border-box } body { margin: 0; font: 14px/20px sans-serif }
  .field { display: flex; flex-direction: column; gap: 4px; width: 280px }
  form { display: grid; gap: 12px; width: 280px } input { height: 36px; background: #fff; border: 1px solid #999; padding: 0 12px }
  .error, .help { font-size: 12px; line-height: 16px; padding: 0 4px }
  .field[data-invalid] .help { display: none }
`;

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
});

const show = async (ui: () => unknown) => {
  const sheet = document.createElement("style");
  sheet.textContent = CSS_TEXT;
  document.body.append(sheet);
  render(ui as never);
  await flush();
  await wait(30);
};

/** Two fields and a button; the first one is wrong when `reason` is not empty. */
const page = (reason: () => string, { help = false } = {}) => (
  <form id="form">
    <TextField class="field" id="a" isInvalid={(() => reason() !== "") as never}>
      <Label>Email</Label>
      <Input id="in" />
      {help ? (
        <Text slot="description" class="help">
          We send a receipt
        </Text>
      ) : null}
      <FieldError class="error" motion={moveFieldMessage}>
        {() => reason()}
      </FieldError>
    </TextField>
    <TextField class="field" id="b">
      <Label>Name</Label>
      <Input />
    </TextField>
    <button id="send" type="button">
      Continue
    </button>
  </form>
);

describe("a message", () => {
  it("comes out from behind its field while what follows makes room, and ends as plain markup", async () => {
    const reason = signal("");
    await show(() => page(reason));
    const before = top("#b");
    const foot = $("#form").getBoundingClientRect().bottom;
    reason.set("An @ is missing");
    await flush();
    expect($(".error").textContent).toBe("An @ is missing");
    // The first picture is the old one.
    expect(Math.abs(top("#b") - before)).toBeLessThan(2);
    expect(Number(getComputedStyle($(".error")).opacity)).toBeLessThan(0.1);
    expect(moving().length).toBeGreaterThan(1);
    await wait(700);
    expect(moving()).toEqual([]);
    expect(top("#b") - before).toBeCloseTo(20, 0);
    expect($("#form").getBoundingClientRect().bottom - foot).toBeCloseTo(20, 0);
    expect($(".error").getAttribute("style")).toBeNull();
    expect(document.querySelectorAll<HTMLElement>(".field")[1]!.style.transform).toBe("");
    expect($(".field").getAttribute("style")).toBeNull();
  });

  it("moves a button that is pressed, which has a transform of its own", async () => {
    const reason = signal("");
    await show(() => page(reason));
    $("#send").style.transform = "scale(0.96)";
    const before = top("#send");
    reason.set("An @ is missing");
    await flush();
    expect(Math.abs(top("#send") - before)).toBeLessThan(2);
    await wait(700);
    expect(top("#send") - before).toBeCloseTo(20, 0);
    expect($("#send").style.cssText).toBe("transform: scale(0.96);");
  });

  it("goes back the same way", async () => {
    const reason = signal("An @ is missing");
    await show(() => page(reason));
    const before = top("#b");
    reason.set("");
    await flush();
    expect($("[class~=error]").getAttribute("aria-hidden")).toBe("true");
    expect(Math.abs(top("#b") - before)).toBeLessThan(2);
    await wait(700);
    await vi.waitFor(() => expect($(".error")).toBeNull(), { timeout: 3000 });
    expect(before - top("#b")).toBeCloseTo(20, 0);
    expect($(".field").getAttribute("style")).toBeNull();
  });

  it("stands still when it is there in the first picture", async () => {
    const reason = signal("An @ is missing");
    const isShown = signal(false);
    await show(() => <Show when={isShown}>{() => page(reason)}</Show>);
    isShown.set(true);
    await flush();
    await picture();
    expect($(".error").textContent).toBe("An @ is missing");
    expect(moving()).toEqual([]);
  });

  it("turns around halfway from the place it has", async () => {
    const reason = signal("");
    await show(() => page(reason));
    const before = top("#b");
    reason.set("An @ is missing");
    await wait(110);
    const half = top("#b");
    expect(half).toBeGreaterThan(before + 1);
    expect(half).toBeLessThan(before + 19.5);
    reason.set("");
    await flush();
    expect(Math.abs(top("#b") - half)).toBeLessThan(5);
    await wait(60);
    reason.set("Type your email");
    await flush();
    expect(document.querySelectorAll(".error").length).toBe(1);
    await wait(700);
    expect($(".error").textContent).toBe("Type your email");
    expect(top("#b") - before).toBeCloseTo(20, 0);
    expect(moving()).toEqual([]);
  });

  it("turns into another reason in the same place", async () => {
    const reason = signal("An @ is missing");
    await show(() => page(reason));
    const element = $(".error");
    const before = top("#b");
    reason.set("The part after @ is missing");
    await flush();
    await picture();
    expect($(".error")).toBe(element);
    expect(element.querySelector("[data-text-stage]")).not.toBeNull();
    // Inside the padding of the line, not at its edge.
    expect(getComputedStyle(element.querySelector("[data-text-stage]")!).left).toBe("4px");
    expect(Math.abs(top("#b") - before)).toBeLessThan(0.5);
    await wait(900);
    expect(element.innerHTML.replace(/<!--.*?-->/g, "")).toBe("The part after @ is missing");
    // The text still belongs to whoever renders it.
    reason.set("Type your email");
    await wait(900);
    expect(element.textContent).toBe("Type your email");
  });

  it("takes the place of the help text, and gives it back: nothing below moves", async () => {
    const reason = signal("");
    await show(() => page(reason, { help: true }));
    const before = top("#b");
    const seen: number[] = [];
    const watch = async (ms: number) => {
      for (const end = performance.now() + ms; performance.now() < end; await picture()) seen.push(top("#b"));
    };
    reason.set("An @ is missing");
    await flush();
    expect($(".help[aria-hidden]")).not.toBeNull();
    await watch(700);
    expect(document.querySelectorAll(".help").length).toBe(1);
    expect($(".error").textContent).toBe("An @ is missing");
    reason.set("");
    await watch(900);
    expect($(".error")).toBeNull();
    expect($(".help").textContent).toBe("We send a receipt");
    expect(Math.max(...seen.map((at) => Math.abs(at - before)))).toBeLessThan(0.5);
    expect(moving()).toEqual([]);
  });

  it("does the same when the app itself puts one in the place of the other", async () => {
    const reason = signal("");
    await show(() => (
      <form id="form">
        <TextField class="field" isInvalid={(() => reason() !== "") as never}>
          <Label>Email</Label>
          <Input />
          {reason() ? (
            <FieldError class="error" motion={moveFieldMessage}>
              {() => reason()}
            </FieldError>
          ) : (
            <Text slot="description" class="help" style={{ display: "block" }}>
              We send a receipt
            </Text>
          )}
        </TextField>
        <input id="b" />
      </form>
    ));
    const before = top("#b");
    const seen: number[] = [];
    const watch = async (ms: number) => {
      for (const end = performance.now() + ms; performance.now() < end; await picture()) seen.push(top("#b"));
    };
    reason.set("An @ is missing");
    await flush();
    expect($(".help").getAttribute("aria-hidden")).toBe("true");
    expect($(".error [data-text-stage]")).not.toBeNull();
    await watch(700);
    expect($(".help")).toBeNull();
    reason.set("");
    await flush();
    expect($(".error").getAttribute("aria-hidden")).toBe("true");
    await watch(800);
    expect($(".error")).toBeNull();
    expect($(".help").textContent).toBe("We send a receipt");
    expect(Math.max(...seen.map((at) => Math.abs(at - before)))).toBeLessThan(0.5);
    expect(moving()).toEqual([]);
  });

  it("lets several fields change in one step", async () => {
    const reason = signal("");
    const field = (id: string) => (
      <TextField class="field" id={id} isInvalid={(() => reason() !== "") as never}>
        <Label>{id}</Label>
        <Input />
        <FieldError class="error" motion={moveFieldMessage}>
          {() => reason()}
        </FieldError>
      </TextField>
    );
    await show(() => (
      <form id="form">
        {field("a")}
        {field("b")}
        {field("c")}
        <button id="send">Send</button>
      </form>
    ));
    const before = top("#send");
    reason.set("Required");
    await flush();
    // It has only just left: without the motion it would be 60 down at once.
    expect(Math.abs(top("#send") - before)).toBeLessThan(20);
    let last = before;
    for (const end = performance.now() + 600; performance.now() < end; await picture()) {
      expect(top("#send")).toBeGreaterThanOrEqual(last - 0.6);
      last = top("#send");
    }
    expect(top("#send") - before).toBeCloseTo(60, 0);
  });
});

describe("a field that is sent wrong", () => {
  const form = () => (
    <Form id="form">
      <TextField class="field" id="a" isRequired>
        <Label>Email</Label>
        <Input id="in" />
        <FieldError class="error" motion={moveFieldMessage} />
      </TextField>
      <Button type="submit" id="send">
        Send
      </Button>
    </Form>
  );
  const farthest = async () => {
    let most = 0;
    for (const end = performance.now() + 250; performance.now() < end; await picture()) most = Math.max(most, Math.abs(x($("#in"))));
    return most;
  };

  it("nudges once, and again when it is sent again", async () => {
    await show(form);
    $("#send").click();
    expect(await farthest()).toBeGreaterThan(3);
    await wait(300);
    expect($(".error").textContent).not.toBe("");
    expect(moving()).toEqual([]);
    expect($("#in").style.transform).toBe("");
    $("#send").click();
    expect(await farthest()).toBeGreaterThan(3);
  });

  it("does not while it is typed into", async () => {
    const reason = signal("");
    await show(() => page(reason));
    $("#in").focus();
    $<HTMLInputElement>("#in").value = "a";
    $("#in").dispatchEvent(new InputEvent("input", { bubbles: true }));
    reason.set("An @ is missing");
    expect(await farthest()).toBe(0);
    expect($(".error")).not.toBeNull();
  });
});
