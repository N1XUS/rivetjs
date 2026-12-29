// The focus and the open picture of TvRemote.Shelves, without a page.
import { signal } from "@rivetjs/reactivity";
import { expect, test } from "vitest";

import type { TvShelf } from "../src/components/tv-remote/shelves/context.ts";
import { createShelvesFocus } from "../src/components/tv-remote/shelves/focus.ts";

test("an open picture goes back although its rows are gone, and nothing opens without a picture", () => {
  const rows = signal<TvShelf[]>([{ title: "Films", items: [{ id: "a", name: "Harbour" }] } as unknown as TvShelf]);
  const heard: string[] = [];
  const focus = createShelvesFocus({
    get rows() {
      return rows();
    },
    onOpenChange: (isOpen, item) => heard.push(`${isOpen} ${item.id}`),
  });
  focus.open(true);
  rows.set([]);
  expect(focus.item()).toBeUndefined();
  focus.open(false);
  expect(focus.isOpen()).toBe(false);
  focus.open(true);
  expect(focus.isOpen()).toBe(false);
  expect(heard).toEqual(["true a", "false a"]);
});
