// `@rivetjs/cdk/swipe-reply` in Chromium: pull to answer (mark, slack, cancel, RTL), hold for the bar, sliding and tapping to pick, the
// flight and what is left after it, picking the same one again, keys and focus, and the quote box.
import { afterEach, describe, expect, it } from "vitest";
import { attachSwipeReply, reactionCounts, moveQuote, type SwipeReplyOptions } from "../swipe-reply/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  detach = undefined;
  host?.remove();
});

const IDS = ["heart", "up", "laugh"];
const icon = `<svg width="20" height="20" data-reaction-icon></svg>`;
function mount(options: Omit<SwipeReplyOptions, "onOpenChange" | "onReact"> = {}, { dir = "ltr", top = 100 } = {}) {
  host = document.createElement("div");
  host.dir = dir;
  host.style.cssText = `position:fixed;inset:0;padding:${top}px 60px 0`;
  host.innerHTML = `<div data-swipe-reply style="position:relative;width:200px;height:40px"><div data-reply-content style="position:relative;height:100%">
    <span data-reply-arrow style="position:absolute;inset-inline-end:100%;width:32px;height:32px;opacity:0"></span></div><button id="react">React</button></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-swipe-reply]")!;
  const content = root.querySelector<HTMLElement>("[data-reply-content]")!;
  const log: string[] = [];
  let reaction: string | null = null;
  const self = attachSwipeReply(root, {
    onReply: () => log.push("reply"),
    ...options,
    onOpenChange(isOpen) {
      log.push(isOpen ? "open" : "closed");
      root.querySelector("[data-reaction-bar]")?.remove();
      if (!isOpen) return;
      const bar = document.createElement("div");
      bar.setAttribute("data-reaction-bar", "");
      bar.style.cssText = "position:absolute;display:flex;padding:4px";
      bar.innerHTML = IDS.map(
        (id) => `<button data-reaction="${id}" aria-pressed="${id === reaction}" style="width:44px;height:44px;padding:0;border:0">${icon}</button>`,
      ).join("");
      bar.addEventListener("click", (event) => self.pick((event.target as Element).closest<HTMLElement>("[data-reaction]")!));
      bar.addEventListener("keydown", (event) => self.key(event));
      root.append(bar);
    },
    onReact(id) {
      log.push(`react ${id}`);
      reaction = id;
      content.querySelector("[data-reaction-badge]")?.remove();
      if (id)
        content.insertAdjacentHTML(
          "beforeend",
          `<span data-reaction-badge="${id}" style="position:absolute;right:-8px;bottom:-10px"><i data-reaction-spot></i>${icon}</span>`,
        );
    },
  });
  detach = () => self.destroy();
  const bar = () => root.querySelector<HTMLElement>("[data-reaction-bar]");
  return { root, content, self, log, bar, badge: () => content.querySelector<HTMLElement>("[data-reaction-badge]") };
}
let time = 0;
const send = (target: EventTarget, type: string, x: number, y = 120, pointerType = "touch") => {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, buttons: 1, pointerType });
  Object.defineProperty(event, "timeStamp", { value: (time += 40) });
  target.dispatchEvent(event);
};
const pull = (target: EventTarget, distance: number, end: "pointerup" | "pointercancel" | "" = "pointerup", pointerType = "touch") => {
  const start = 150 + 7 * Math.sign(distance);
  send(target, "pointerdown", 150, 120, pointerType);
  send(window, "pointermove", start, 120, pointerType);
  for (let i = 1; i <= 4; i++) send(window, "pointermove", start + (distance * i) / 4, 120, pointerType);
  if (end) send(window, end, start + distance, 120, pointerType);
};
const hold = async (target: EventTarget, ms = 430) => {
  send(target, "pointerdown", 150);
  // The press says when it began; the hold counts from there.
  await sleep(ms);
};
const xOf = (element: Element) => Math.round(new DOMMatrix(getComputedStyle(element).transform).e);

describe("pull to answer", () => {
  it("answers from 56 px on, with some slack on the way back", async () => {
    const { root, content, log } = mount();
    pull(content, 50);
    expect(log).toEqual([]);
    await sleep(500);
    pull(content, 58, "");
    expect(root.hasAttribute("data-armed")).toBe(true);
    send(window, "pointermove", 157 + 48);
    expect(root.hasAttribute("data-armed")).toBe(true);
    send(window, "pointermove", 157 + 40);
    expect(root.hasAttribute("data-armed")).toBe(false);
    send(window, "pointerup", 157 + 40);
    expect(log).toEqual([]);
    await sleep(500);
    pull(content, 60);
    expect(log).toEqual(["reply"]);
    await sleep(700);
    expect(root.hasAttribute("data-swiping")).toBe(false);
    expect(content.style.transform).toBe("");
  });

  it("slows down far out and does not follow the other way", () => {
    const { content } = mount();
    pull(content, 160, "");
    expect(xOf(content)).toBeGreaterThan(72);
    expect(xOf(content)).toBeLessThan(112);
    send(window, "pointercancel", 317);
    detach!();
    host!.remove();
    const other = mount();
    pull(other.content, -160, "");
    expect(xOf(other.content)).toBeGreaterThan(-20);
    send(window, "pointercancel", 0);
  });

  it("does nothing when cancelled, disabled or without onReply", () => {
    const { content, log } = mount();
    pull(content, 80, "pointercancel");
    expect(log).toEqual([]);
    detach!();
    host!.remove();
    for (const options of [{ isDisabled: true }, { onReply: undefined }]) {
      const other = mount(options);
      pull(other.content, 80);
      expect(other.log).toEqual([]);
      expect(xOf(other.content)).toBe(0);
      detach!();
      host!.remove();
    }
  });

  it("goes the other way in right-to-left", () => {
    const { content, log } = mount({}, { dir: "rtl" });
    pull(content, 80);
    expect(log).toEqual([]);
    pull(content, -80);
    expect(log).toEqual(["reply"]);
  });

  it("leaves the mouse to a text that can be selected", () => {
    const { content, log } = mount({ isSelectable: true });
    pull(content, 80, "pointerup", "mouse");
    expect(log).toEqual([]);
    pull(content, 80);
    expect(log).toEqual(["reply"]);
  });
});

describe("reactions", () => {
  it("opens above after 380 ms, stays when let go, and closes on a press outside", async () => {
    const { content, root, log, bar } = mount();
    await hold(content, 300);
    expect(log).toEqual([]);
    await sleep(130);
    expect(log).toEqual(["open"]);
    send(window, "pointerup", 150);
    await sleep(700);
    const box = bar()!.getBoundingClientRect();
    expect(Math.round(root.getBoundingClientRect().top - box.bottom)).toBe(8);
    expect(Math.round(box.left)).toBe(60);
    send(document.body, "pointerdown", 5, 500);
    await sleep(250);
    expect(log).toEqual(["open", "closed"]);
    expect(root.hasAttribute("data-reacting")).toBe(false);
  });

  it("opens below when there is no room above", async () => {
    const { content, root, bar } = mount({}, { top: 20 });
    await hold(content);
    await sleep(700);
    expect(Math.round(bar()!.getBoundingClientRect().top - root.getBoundingClientRect().bottom)).toBe(8);
  });

  it("does not pull while the bar is open, and slides to pick", async () => {
    const { content, log, bar, badge, root } = mount();
    await hold(content);
    await sleep(500);
    const middle = bar()!.children[1]!.getBoundingClientRect();
    send(window, "pointermove", middle.x + 22, middle.y + 60);
    expect(xOf(content)).toBe(0);
    send(window, "pointerup", middle.x + 22, middle.y + 60);
    expect(log.slice(0, 2)).toEqual(["open", "react up"]);
    await sleep(60);
    const moving = badge()!.querySelector("svg")!.getAnimations();
    expect(moving.length).toBeGreaterThan(1);
    expect(badge()!.querySelectorAll("[data-reaction-spark]")).toHaveLength(7);
    await sleep(1300);
    expect(badge()!.querySelector("svg")!.getAnimations()).toHaveLength(0);
    expect(badge()!.querySelectorAll("[data-reaction-spark]")).toHaveLength(0);
    expect(root.hasAttribute("data-reacting")).toBe(false);
  });

  it("starts the flight at the icon, hops twice, and lets the message give", async () => {
    const { content, bar, badge, self } = mount();
    self.open();
    await sleep(700);
    const button = bar()!.children[2] as HTMLElement;
    const from = button.querySelector("svg")!.getBoundingClientRect();
    self.pick(button);
    const svg = badge()!.querySelector("svg")!;
    const at = svg.getBoundingClientRect();
    expect(Math.abs(at.x + at.width / 2 - from.x - from.width / 2)).toBeLessThan(6);
    expect(Math.abs(at.y + at.height / 2 - from.y - from.height / 2)).toBeLessThan(6);
    const rest = { top: 0, lowest: 0 };
    const heights: number[] = [];
    for (const animation of [...svg.getAnimations(), ...content.getAnimations()]) animation.pause();
    const flight = Number(svg.getAnimations().at(-1)!.effect!.getComputedTiming().delay);
    for (let ms = 0; ms <= 680; ms += 10) {
      for (const animation of [...svg.getAnimations(), ...content.getAnimations()]) animation.currentTime = flight + ms;
      heights.push(new DOMMatrix().translate(...(getComputedStyle(svg).translate.split(" ").map(parseFloat) as [number, number])).f || 0);
      rest.lowest = Math.max(rest.lowest, parseFloat(getComputedStyle(content).translate.split(" ")[1] ?? "0") || 0);
    }
    const tops = heights.filter((y, i) => i > 0 && y < -3 && y <= heights[i - 1]! && y < (heights[i + 1] ?? 0));
    expect(tops.map(Math.round)).toEqual([-19, -7]);
    expect(rest.lowest).toBeGreaterThan(6);
  });

  it("lands on the message that takes its place when the app builds the list again", async () => {
    host = document.createElement("div");
    host.style.cssText = "position:fixed;inset:0;padding:100px 60px";
    const message = (text: string, badge = "") =>
      `<div data-swipe-reply style="position:relative;width:200px;height:40px"><div data-reply-content>${text}${badge}</div></div>`;
    host.innerHTML = message("one") + message("two");
    document.body.append(host);
    const root = host.children[1] as HTMLElement;
    const self = attachSwipeReply(root, {
      onOpenChange(isOpen) {
        if (isOpen)
          root.insertAdjacentHTML("beforeend", `<div data-reaction-bar style="position:absolute"><button data-reaction="heart">${icon}</button></div>`);
      },
      onReact: (id) => void requestAnimationFrame(() => (host!.innerHTML = message("one") + message("two", `<i data-reaction-badge="${id}">${icon}</i>`))),
    });
    detach = () => self.destroy();
    self.open();
    self.pick(root.querySelector<HTMLElement>("[data-reaction]")!);
    await sleep(100);
    const now = host.children[1]!;
    expect(now).not.toBe(root);
    expect(now.hasAttribute("data-reacting")).toBe(true);
    expect(now.querySelector("svg")!.getAnimations().length).toBeGreaterThan(1);
    await sleep(1500);
    expect(now.hasAttribute("data-reacting")).toBe(false);
  });

  it("takes the reaction off when the same one is picked again", async () => {
    const { self, bar, log, badge } = mount();
    const pick = async () => {
      self.open();
      await sleep(30);
      self.pick(bar()!.children[0] as HTMLElement);
      await sleep(200);
    };
    await pick();
    expect(badge()).not.toBe(null);
    await pick();
    expect(log.filter((entry) => entry.startsWith("react"))).toEqual(["react heart", "react null"]);
    expect(badge()).toBe(null);
    expect(document.querySelectorAll("[data-reply-content] svg")).toHaveLength(0);
  });

  it("comes back when it is opened again while it leaves", async () => {
    const { self, bar, log } = mount();
    document.getElementById("react")!.focus();
    self.open();
    await sleep(30);
    self.pick(bar()!.children[0] as HTMLElement);
    self.open();
    expect(bar()!.contains(document.activeElement)).toBe(true);
    await sleep(700);
    expect(getComputedStyle(bar()!).opacity).toBe("1");
    expect(getComputedStyle(bar()!.children[0]!).visibility).toBe("visible");
    expect(log).toEqual(["open", "react heart", "open"]);
  });

  it("works with the keyboard and gives the focus back", async () => {
    const { self, bar } = mount();
    const button = document.getElementById("react")!;
    button.focus();
    self.open();
    expect(document.activeElement).toBe(bar()!.children[0]);
    const key = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    key("ArrowLeft");
    expect(document.activeElement).toBe(bar()!.children[2]);
    key("Home");
    key("ArrowRight");
    expect(document.activeElement).toBe(bar()!.children[1]);
    key("Escape");
    expect(self.isOpen).toBe(false);
    expect(document.activeElement).toBe(button);
  });
});

describe("content of the app", () => {
  /** A bar with buttons of its own width and a gap, and a message that others have reacted to. */
  const counted = (dir = "ltr") => {
    host = document.createElement("div");
    host.dir = dir;
    host.style.cssText = "position:fixed;inset:0;padding:100px 60px";
    host.innerHTML = `<div data-swipe-reply style="position:relative;width:200px;height:40px"><div data-reply-content style="position:relative;height:100%">Hi
      <div style="position:absolute;right:0;bottom:-10px;display:flex">${["heart", "up"]
        .map(
          (id) =>
            `<button data-reaction-count="${id}" style="position:relative;display:flex"><i data-reaction-icon style="width:16px;height:16px"></i><b>2</b></button>`,
        )
        .join("")}</div></div></div>`;
    document.body.append(host);
    const root = host.querySelector<HTMLElement>("[data-swipe-reply]")!;
    const log: string[] = [];
    let own: string | null = "heart";
    const self = attachSwipeReply(root, {
      onOpenChange(isOpen) {
        root.querySelector("[data-reaction-bar]")?.remove();
        if (!isOpen) return;
        root.insertAdjacentHTML(
          "beforeend",
          `<div data-reaction-bar style="position:absolute;display:flex;gap:10px;padding:4px"><button data-reaction="heart" aria-pressed="${own === "heart"}" style="width:44px;height:44px;padding:0;border:0"></button><span style="width:30px"></span><button data-reaction="up" aria-pressed="${own === "up"}" style="width:44px;height:44px;padding:0;border:0"></button><button data-reaction-more style="width:110px;height:44px;padding:0;border:0">More</button></div>`,
        );
        root.querySelector("[data-reaction-more]")!.addEventListener("click", () => log.push("more"));
      },
      onReact: (id) => log.push(`react ${(own = id)}`),
    });
    detach = () => self.destroy();
    return { root, self, log, button: (name: string) => root.querySelector<HTMLElement>(`[data-reaction-bar] [${name}]`)! };
  };
  const slideTo = async (root: HTMLElement, find: () => HTMLElement, share = 0.5) => {
    await hold(root.querySelector("[data-reply-content]")!);
    await sleep(500);
    const box = find().getBoundingClientRect();
    send(window, "pointermove", box.x + box.width * share, box.y + 60);
  };

  it.each(["ltr", "rtl"])("the finger is on the button under it, whatever the widths (%s)", async (dir) => {
    const { root, log, button } = counted(dir);
    await slideTo(root, () => button("data-reaction-more"), 0.15);
    await sleep(60);
    expect(button("data-reaction-more").style.transform).toContain("translateY(-");
    expect(button("data-reaction=up").style.transform).toBe("");
    send(window, "pointerup", button("data-reaction-more").getBoundingClientRect().x + 20, 160);
    expect(log).toEqual(["more"]);
  });

  it("a button of the bar that is off is neither raised, picked nor focused", async () => {
    const { root, self, log, button } = counted();
    await hold(root.querySelector("[data-reply-content]")!);
    await sleep(500);
    const up = button("data-reaction=up") as HTMLButtonElement;
    up.disabled = true;
    const box = up.getBoundingClientRect();
    send(window, "pointermove", box.x + 22, box.y + 60);
    await sleep(60);
    expect(up.style.transform).toBe("");
    send(window, "pointerup", box.x + 22, box.y + 60);
    expect(log).toEqual([]);
    await sleep(300);
    self.open();
    await sleep(60);
    const again = button("data-reaction=up") as HTMLButtonElement;
    again.disabled = true;
    self.pick(again);
    expect(log).toEqual([]);
    button("data-reaction=heart").focus();
    self.key(new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }));
    expect(document.activeElement).toBe(button("data-reaction-more"));
  });

  it("the reactions of others are not yours: picking one adds it, picking yours takes it off", async () => {
    const { root, self, log, button } = counted();
    self.open();
    await sleep(30);
    self.pick(button("data-reaction=up"));
    await sleep(250);
    self.open();
    await sleep(30);
    self.pick(button("data-reaction=up"));
    expect(log).toEqual(["react up", "react null"]);
    expect(root.querySelectorAll("[data-reaction-count]")).toHaveLength(2);
  });

  it("the icon of the others stays until yours lands on it", async () => {
    const { root, self, button } = counted();
    self.open();
    await sleep(700);
    self.pick(button("data-reaction=up"));
    const count = root.querySelector<HTMLElement>("[data-reaction-count=up]")!;
    const [flying, standing] = count.querySelectorAll("i");
    expect(flying!.getAnimations().length).toBeGreaterThan(1);
    expect(standing!.getAnimations()).toHaveLength(0);
    expect(standing!.offsetLeft).toBe(flying!.offsetLeft);
    expect(standing!.offsetTop).toBe(flying!.offsetTop);
    await sleep(1500);
    expect(count.querySelectorAll("i")).toHaveLength(1);
    expect(count.querySelectorAll("[data-reaction-spark]")).toHaveLength(0);
  });

  describe("numbers of several people", () => {
    /** A row as an app would write it: `write` changes choice and numbers, with the motion around it. */
    const rowOf = () => {
      host = document.createElement("div");
      host.innerHTML = `<div style="position:relative;width:300px;height:60px"><div id="row" style="position:absolute;right:0;top:20px;display:flex;isolation:isolate"><span data-reaction-pill style="position:absolute;inset:0;z-index:-2"></span></div></div>`;
      document.body.append(host);
      const row = host.querySelector<HTMLElement>("#row")!;
      const motion = reactionCounts(() => row);
      const write = (mine: string | null, ids: string[]): void => {
        for (const old of row.querySelectorAll<HTMLElement>("[data-reaction-count]")) if (!ids.includes(old.dataset.reactionCount!)) old.remove();
        for (const id of ids) {
          let count = row.querySelector<HTMLElement>(`[data-reaction-count=${id}]`);
          if (!count) {
            row.insertAdjacentHTML(
              "beforeend",
              `<button data-reaction-count="${id}" style="position:relative;width:40px;height:24px;padding:0;border:0"><span data-reaction-plate style="position:absolute;inset:0;z-index:-1"></span><i data-reaction-icon style="display:block;width:16px;height:16px"></i></button>`,
            );
            count = row.lastElementChild as HTMLElement;
          }
          count.setAttribute("aria-pressed", String(id === mine));
        }
      };
      const change = (mine: string | null, ids: string[]): void => {
        motion.note();
        write(mine, ids);
        motion.go();
        for (const animation of document.getAnimations()) animation.pause();
      };
      const left = (selector: string) =>
        Math.round(row.querySelector(selector)!.getBoundingClientRect().left - host!.firstElementChild!.getBoundingClientRect().left);
      return { row, motion, write, change, left };
    };

    it("the mark behind yours starts where it was, and nothing is left at rest", () => {
      const { row, motion, write, change, left } = rowOf();
      write("a", ["a", "b"]);
      change("b", ["a", "b"]);
      expect(left("[data-reaction-count=b]")).toBe(260);
      expect(left("[data-reaction-count=b] [data-reaction-plate]")).toBe(220);
      motion.end();
      expect(left("[data-reaction-count=b] [data-reaction-plate]")).toBe(260);
      expect(row.getAnimations({ subtree: true })).toHaveLength(0);
    });

    it("the shape around them grows from the size it had, and those that were there start at their place", () => {
      const { row, motion, write, change, left } = rowOf();
      write("a", ["a"]);
      change("a", ["a", "b"]);
      expect(left("[data-reaction-pill]")).toBe(260);
      expect(left("[data-reaction-count=a]")).toBe(260);
      expect(left("[data-reaction-count=a] [data-reaction-plate]")).toBe(260);
      motion.end();
      expect(left("[data-reaction-count=a]")).toBe(220);
      expect(row.offsetWidth).toBe(80);
    });

    it("one that goes fades where it was and cannot be found or pressed", async () => {
      const { row, motion, write } = rowOf();
      write(null, ["a", "b"]);
      motion.note();
      write(null, ["b"]);
      motion.go();
      const ghost = row.lastElementChild as HTMLElement;
      expect(ghost.inert).toBe(true);
      expect(row.querySelectorAll("[data-reaction-count]")).toHaveLength(1);
      await sleep(400);
      expect(ghost.isConnected).toBe(false);
    });
  });

  it("finds a message that was built again although its number has changed", async () => {
    host = document.createElement("div");
    host.style.cssText = "position:fixed;inset:0;padding:100px 60px";
    const message = (text: string, count: number) =>
      `<div data-swipe-reply style="position:relative;width:200px;height:40px"><div data-reply-content>${text}<b data-reaction-count="heart"><i data-reaction-icon></i>${count}</b></div></div>`;
    host.innerHTML = message("one", 1) + message("two", 1);
    document.body.append(host);
    const root = host.children[1] as HTMLElement;
    const self = attachSwipeReply(root, {
      onOpenChange(isOpen) {
        if (isOpen)
          root.insertAdjacentHTML("beforeend", `<div data-reaction-bar style="position:absolute"><button data-reaction="heart">${icon}</button></div>`);
      },
      onReact: () => void (host!.innerHTML = message("one", 1) + message("two", 2)),
    });
    detach = () => self.destroy();
    self.open();
    self.pick(root.querySelector<HTMLElement>("[data-reaction]")!);
    await sleep(100);
    expect(host.children[1]!.hasAttribute("data-reacting")).toBe(true);
  });
});

describe("quote", () => {
  it("opens from nothing and leaves no animation behind", async () => {
    host = document.createElement("div");
    host.innerHTML = `<div data-reply-quote style="position:relative;height:52px"><div style="position:absolute;bottom:0;height:48px"><i data-reply-quote-icon></i><span data-reply-quote-text>Text</span></div></div>`;
    document.body.append(host);
    const box = host.querySelector<HTMLElement>("[data-reply-quote]")!;
    moveQuote(box, true, 0);
    expect(box.offsetHeight).toBeLessThan(8);
    await sleep(500);
    expect(box.offsetHeight).toBe(52);
    expect(box.getAnimations({ subtree: true })).toHaveLength(0);
    box.style.height = "0px";
    moveQuote(box, false, 52);
    expect(box.offsetHeight).toBeGreaterThan(44);
    await sleep(350);
    expect(box.offsetHeight).toBe(0);
  });

  it("says how high it will be, and turns round from where it is", async () => {
    host = document.createElement("div");
    host.innerHTML = `<div data-reply-quote style="position:relative;height:52px"><div style="position:absolute;bottom:0;height:48px"></div></div>`;
    document.body.append(host);
    const box = host.querySelector<HTMLElement>("[data-reply-quote]")!;
    expect(moveQuote(box, true, 0)).toBe(52);
    for (const animation of box.getAnimations()) (animation.pause(), (animation.currentTime = 40));
    const [height, opacity] = [box.offsetHeight, Number(getComputedStyle(box).opacity)];
    expect(height).toBeGreaterThan(4);
    expect(height).toBeLessThan(48);
    for (const animation of box.getAnimations()) animation.play();
    box.style.height = "0px";
    expect(moveQuote(box, false, 52)).toBe(0);
    for (const animation of box.getAnimations()) (animation.pause(), (animation.currentTime = 0));
    expect(Math.abs(box.offsetHeight - height)).toBeLessThan(12);
    expect(Math.abs(Number(getComputedStyle(box).opacity) - opacity)).toBeLessThan(0.3);
    expect(getComputedStyle(box).visibility).toBe("visible");
  });
});
