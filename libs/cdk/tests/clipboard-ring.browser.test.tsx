// A copy goes through a text field that has focus for a moment. The button that was pressed gets it back, and looks as before.
import { afterAll, afterEach, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { copyText } from "../clipboard/index.ts";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

it.each(["mouse", "keyboard"] as const)("a button pressed by %s has the ring it had before", async (way) => {
  document.body.innerHTML = "<button>Copy</button>";
  const button = document.querySelector("button")!;
  const seen: boolean[] = [];
  button.addEventListener("click", () => {
    seen.push(button.matches(":focus-visible"));
    copyText("text");
    seen.push(button.matches(":focus-visible"));
  });
  if (way === "mouse") await userEvent.click(button);
  else {
    await userEvent.keyboard("{Tab}");
    await userEvent.keyboard("{Enter}");
  }
  expect(document.activeElement).toBe(button);
  expect(seen).toEqual(way === "mouse" ? [false, false] : [true, true]);
});

it.each(["mouse", "keyboard"] as const)("a cdk Button pressed by %s as well", async (way) => {
  render(() => <Button onPress={() => void copyText("text")}>Copy</Button>);
  const button = document.querySelector("button")!;
  if (way === "mouse") await userEvent.click(button);
  else {
    await userEvent.keyboard("{Tab}");
    await userEvent.keyboard("{Enter}");
  }
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(document.activeElement).toBe(button);
  expect(button.matches("[data-focus-visible]")).toBe(way === "keyboard");
});
