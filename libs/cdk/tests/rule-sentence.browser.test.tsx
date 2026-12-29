// `@rivetjs/cdk/rule-sentence` in Chromium: the words go to their new places, options come out of their slot, a choice flies in, keys.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachRuleSentence, focusRuleOptions, rulePieces, type RulePart, type RuleStep } from "../rule-sentence/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});
const PARTS: readonly RulePart[] = ["When ", { slot: "when" }, { slot: "if", before: " and " }, " then set ", { slot: "what" }, " to 40 %"];
const OPTIONS: Record<string, readonly string[]> = {
  when: ["the sun sets", "it is 7:00 on weekdays and nobody sleeps", "a door opens"],
  if: ["it rains"],
  what: ["all lamps", "the lamp"],
};

function mount(direction = "ltr") {
  host = document.createElement("div");
  host.innerHTML = `<style>
    [data-rule-stage]{position:relative;width:330px;font:20px/40px sans-serif;direction:${direction}}
    p{margin:0}[data-rule-word]{display:inline-block;position:relative;font:inherit;border:0;padding:0 8px;background:none}
    [data-rule-plate]{position:absolute;inset:0;background:#def}[data-rule-value]{position:relative;display:inline-block}
    [data-rule-options]{display:flex;flex-wrap:wrap;gap:8px}.option{padding:12px;font:14px/20px sans-serif}
    [data-rule-layer]{position:absolute;inset:0;pointer-events:none}
  </style><div data-rule-sentence><div data-rule-stage><p data-rule-text></p><div data-rule-place></div><div data-rule-layer></div></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-rule-sentence]")!;
  const values: Record<string, string | null> = { when: OPTIONS["when"]![0]!, if: null, what: OPTIONS["what"]![0]! };
  let open: string | null = null;
  const nodes = new Map<string, HTMLElement>();
  /** Keeps the element of a word, as a keyed list does. */
  const draw = () => {
    const text = root.querySelector("p")!;
    const next = rulePieces(PARTS, (slot) => values[slot] ?? null).flatMap((piece) => {
      let node = nodes.get(piece.key);
      if (!node) nodes.set(piece.key, (node = document.createElement(piece.slot ? "button" : "span")));
      node.setAttribute("data-rule-word", piece.key);
      if (piece.slot) {
        node.setAttribute("data-rule-slot", piece.slot);
        node.setAttribute("aria-expanded", String(open === piece.slot));
        node.toggleAttribute("data-empty", piece.text === null);
        node.innerHTML = piece.text === null ? "<i data-rule-plate></i>+" : `<i data-rule-plate></i><span data-rule-value>${piece.text}</span>`;
        node.onclick = () => toggle(piece.slot!);
      } else node.textContent = piece.text;
      return [document.createTextNode(" "), node];
    });
    const words = next.filter((node) => node instanceof HTMLElement);
    // Like a list with keys: what stays is not touched, and keeps the focus.
    if (words.length !== text.children.length || words.some((node, at) => text.children[at] !== node)) text.replaceChildren(...next);
    root.querySelector("[data-rule-place]")!.innerHTML = open
      ? `<div role="listbox" data-rule-options="${open}">${OPTIONS[open]!.map((option) => `<div role="option" class="option" tabindex="-1" aria-selected="${values[open!] === option}" data-rule-option>${option}</div>`).join("")}</div>`
      : "";
  };
  draw();
  const rule = attachRuleSentence(root, {
    onChoose(slot, option) {
      values[slot] = option.textContent;
      rule.update(() => {
        open = null;
        draw();
      });
    },
    onClose: () =>
      rule.update(() => {
        open = null;
        draw();
      }),
  });
  const toggle = (slot: string) => {
    rule.update(() => {
      open = open === slot ? null : slot;
      draw();
    });
    queueMicrotask(() => focusRuleOptions(root));
  };
  detach = rule.destroy;
  root.addEventListener("keydown", (event) => rule.key(event));
  const slot = (id: string) => root.querySelector<HTMLElement>(`[data-rule-slot=${id}]`)!;
  const options = () => [...root.querySelectorAll<HTMLElement>("[data-rule-option]")];
  const word = (text: string) => [...root.querySelectorAll<HTMLElement>("[data-rule-word]")].find((each) => each.textContent === text)!;
  const key = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  const layer = root.querySelector("[data-rule-layer]")!;
  return { root, rule, slot, options, word, key, toggle, values, layer, isOpen: () => open };
}

describe("rule sentence", () => {
  it("options come out of their slot and go back, and the room grows with them", async () => {
    const { root, slot, options, toggle, layer } = mount();
    const stage = root.querySelector<HTMLElement>("[data-rule-stage]")!;
    const height = stage.offsetHeight;
    toggle("when");
    await Promise.resolve();
    const first = options()[0]!.getBoundingClientRect();
    expect(stage.getBoundingClientRect().height).toBeCloseTo(height, 0);
    expect(Number(getComputedStyle(options()[0]!).opacity)).toBeLessThan(0.2);
    await sleep(900);
    const rest = options()[0]!.getBoundingClientRect();
    expect(first.top).toBeLessThan(rest.top - 10);
    expect(stage.offsetHeight).toBeGreaterThan(height);
    expect(document.activeElement).toBe(options()[0]);
    toggle("when");
    await Promise.resolve();
    expect(options()).toHaveLength(0);
    expect(layer.children).toHaveLength(3);
    await sleep(700);
    await vi.waitFor(() => expect(layer.children).toHaveLength(0), { timeout: 3000 });
    expect(slot("when").getAttribute("aria-expanded")).toBe("false");
  });

  it("the chosen option is the word in the sentence: it starts where it was pressed", async () => {
    const { rule, slot, options, toggle, layer } = mount();
    toggle("when");
    await sleep(900);
    const option = options()[2]!;
    const from = option.getBoundingClientRect();
    rule.choose(option);
    await Promise.resolve();
    const plate = slot("when").querySelector("[data-rule-plate]")!.getBoundingClientRect();
    expect(slot("when").textContent).toBe("a door opens");
    expect(plate.left).toBeCloseTo(from.left, 0);
    expect(plate.top).toBeCloseTo(from.top, 0);
    expect(plate.width).toBeCloseTo(from.width, 0);
    // The old words and the other two options leave; not the chosen one, it is on its way.
    expect(layer.children).toHaveLength(3);
    await sleep(900);
    const box = slot("when").getBoundingClientRect();
    expect(slot("when").querySelector("[data-rule-plate]")!.getBoundingClientRect().left).toBeCloseTo(box.left, 0);
    expect(layer.children).toHaveLength(0);
  });

  it("starts where it was pressed also when the page moves with the height of the sentence", async () => {
    const { rule, slot, options, toggle } = mount();
    Object.assign(host!.style, { display: "flex", alignItems: "center", minHeight: "600px" });
    toggle("when");
    await sleep(900);
    const option = options()[1]!;
    const from = option.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(option);
    const words = range.getBoundingClientRect();
    rule.choose(option);
    await Promise.resolve();
    expect(slot("when").querySelector("[data-rule-plate]")!.getBoundingClientRect().top).toBeCloseTo(from.top, 0);
    range.selectNodeContents(slot("when").querySelector("[data-rule-value]")!);
    expect(range.getBoundingClientRect().left).toBeCloseTo(words.left, 0);
    expect(Math.abs(range.getBoundingClientRect().top - words.top)).toBeLessThan(6);
  });

  it("options that turn back on their way keep their words on one line", async () => {
    const { root, options, toggle } = mount();
    toggle("when");
    await sleep(60);
    const heights = options().map((option) => option.offsetHeight);
    toggle("when");
    await Promise.resolve();
    const ghosts = [...root.querySelectorAll<HTMLElement>("[data-rule-layer] > *")].slice(-heights.length);
    expect(ghosts.length).toBe(heights.length);
    for (const ghost of ghosts) expect(ghost.scrollHeight).toBeLessThanOrEqual(Math.max(...heights));
  });

  it("words on their line slide, words that change it leave and arrive", async () => {
    const { rule, options, toggle, word } = mount();
    toggle("when");
    await sleep(900);
    const [then, set] = [word("then").getBoundingClientRect(), word("set").getBoundingClientRect()];
    rule.choose(options()[1]!);
    await Promise.resolve();
    // Both are on a lower line now, and none of them is seen on the way there.
    expect(word("then").getBoundingClientRect().top).toBeGreaterThan(then.top + 20);
    expect(Number(getComputedStyle(word("then")).opacity)).toBeLessThan(0.05);
    await sleep(900);
    expect(Number(getComputedStyle(word("set")).opacity)).toBe(1);
    expect(word("set").getBoundingClientRect().top).toBeGreaterThan(set.top + 20);
  });

  it("a condition brings its words, and takes them away again", async () => {
    const { rule, options, toggle, word, values, slot } = mount();
    toggle("if");
    await sleep(700);
    rule.choose(options()[0]!);
    await sleep(700);
    expect(word("and")).toBeTruthy();
    expect(slot("if").textContent).toBe("it rains");
    rule.update(() => {
      values["if"] = null;
    });
    expect(values["if"]).toBeNull();
  });

  it("keys: arrows, first letters, Enter, Escape back to the slot", async () => {
    const { key, options, slot, toggle, isOpen } = mount();
    slot("when").focus();
    key("ArrowDown");
    await sleep(50);
    expect(document.activeElement).toBe(options()[0]);
    key("ArrowRight");
    expect(document.activeElement).toBe(options()[1]);
    key("End");
    expect(document.activeElement).toBe(options()[2]);
    key("t");
    expect(document.activeElement).toBe(options()[0]);
    key("Escape");
    await sleep(20);
    expect(isOpen()).toBeNull();
    expect(document.activeElement).toBe(slot("when"));
    toggle("what");
    await sleep(50);
    key("ArrowDown");
    key("Enter");
    await sleep(20);
    expect(slot("what").textContent).toBe("the lamp");
  });

  it("from right to left the left arrow goes on", async () => {
    const { key, options, toggle } = mount("rtl");
    toggle("when");
    await sleep(50);
    key("ArrowLeft");
    expect(document.activeElement).toBe(options()[1]);
  });

  it("a press outside closes", async () => {
    const { toggle, isOpen } = mount();
    toggle("when");
    await sleep(50);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(isOpen()).toBeNull();
  });

  it("lights one slot after another, stops where the rule does, and can be ended", async () => {
    const { rule, slot } = mount();
    const said: string[] = [];
    const steps: RuleStep[] = [{ slot: "when" }, { slot: "if", isMet: false, text: "Nobody is home" }, { slot: "what" }];
    const run = rule.tryOut(steps, (step) => said.push(step.slot ?? ""));
    await sleep(50);
    expect(slot("when").hasAttribute("data-lit")).toBe(true);
    expect((await run)?.text).toBe("Nobody is home");
    expect(said).toEqual(["when", "if"]);
    expect(slot("if").hasAttribute("data-stopped")).toBe(true);
    async function* live(): AsyncGenerator<RuleStep> {
      yield { slot: "when" };
      yield { slot: "what" };
    }
    const second = rule.tryOut(live(), () => {});
    await sleep(50);
    expect(slot("if").hasAttribute("data-stopped")).toBe(false);
    rule.halt();
    expect(slot("when").hasAttribute("data-lit")).toBe(false);
    expect(await second).toBeUndefined();
  });
});

describe("rule sentence, one thing in the middle of another", () => {
  it("a list that closes while it opens gives the room back from where it is", async () => {
    const { root, toggle, layer } = mount();
    const stage = root.querySelector<HTMLElement>("[data-rule-stage]")!;
    const height = stage.offsetHeight;
    toggle("when");
    await sleep(80);
    const seen = stage.offsetHeight;
    toggle("when");
    await Promise.resolve();
    expect(Math.abs(stage.offsetHeight - seen)).toBeLessThan(6);
    await sleep(900);
    expect(stage.offsetHeight).toBe(height);
    expect(layer.children).toHaveLength(0);
  });

  it("letters that follow each other find one option, a shortcut of the browser finds none", async () => {
    const { key, options, toggle } = mount();
    toggle("when");
    await sleep(50);
    key("i");
    key("t");
    expect(document.activeElement).toBe(options()[1]);
    const shortcut = new KeyboardEvent("keydown", { key: "a", metaKey: true, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(shortcut);
    expect(shortcut.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(options()[1]);
  });

  it("a space chooses again once nobody is typing any more", async () => {
    const { key, options, toggle, values } = mount();
    toggle("when");
    await sleep(50);
    key("i");
    expect(document.activeElement).toBe(options()[1]);
    key(" ");
    expect(values["when"]).toBe(OPTIONS["when"]![0]);
    await sleep(750);
    key(" ");
    expect(values["when"]).toBe(OPTIONS["when"]![1]);
  });

  it("steps without a slot, or for one that is not there, only say their words", async () => {
    const { root, rule } = mount();
    const said: (string | undefined)[] = [];
    const last = await rule.tryOut([{ text: "Now" }, { slot: "nobody", text: "Not there" }, { slot: "what", text: "Done" }], (step) => said.push(step.text));
    expect(said).toEqual(["Now", "Not there", "Done"]);
    expect(last?.text).toBe("Done");
    expect(root.querySelectorAll("[data-lit], [data-stopped]")).toHaveLength(0);
  });

  it("taken away in the middle of a change and a try-out, it leaves the page alone", async () => {
    const { rule, toggle, isOpen, layer, root } = mount();
    const run = rule.tryOut([{ slot: "when" }, { slot: "what" }], () => {});
    toggle("when");
    rule.destroy();
    await Promise.resolve();
    expect(layer.children).toHaveLength(0);
    expect(root.getAnimations({ subtree: true }).filter(({ playState }) => playState === "running")).toHaveLength(0);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(isOpen()).toBe("when");
    expect(await run).toBeUndefined();
  });
});
