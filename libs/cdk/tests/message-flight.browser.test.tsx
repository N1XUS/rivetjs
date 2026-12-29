// `@rivetjs/cdk/chat/message-flight` in Chromium: where the copy is at the first and the last frame, what the older messages do,
// texts that break differently, a button as the source, two in a row, late and missing messages, reduced motion.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { flyMessage, makeRoom, type MessageFlightOptions } from "../chat/message-flight/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const micro = () => new Promise<void>((resolve) => queueMicrotask(resolve));
const CSS = `.chat{position:fixed;left:20px;top:10px;width:360px;font:16px/20px monospace}
.log{height:300px;overflow-y:auto;display:flex;flex-direction:column-reverse}
.stack{flex-shrink:0;margin-bottom:auto;display:flex;flex-direction:column;gap:10px;padding:10px}
.you{display:flex;flex-direction:column;align-items:flex-end}.you p{margin:0;max-width:200px;padding:8px 12px;background:rgb(0,0,200);color:#fff;overflow-wrap:anywhere;white-space:pre-wrap}
.other{height:60px;flex-shrink:0}
textarea{display:block;box-sizing:border-box;width:360px;height:60px;margin:0;border:1px solid;padding:10px;font:16px/20px monospace;color:rgb(10,10,10);resize:none}
button{font:16px/20px monospace;padding:6px 10px;border:0}`;

let host: HTMLElement;
let stack: HTMLElement;
let field: HTMLTextAreaElement;
let log: HTMLElement;
beforeEach(() => {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><section class="chat"><div class="log" data-chat-viewport><div class="stack"></div></div><textarea></textarea><button>Hello there</button></section>`;
  document.body.append(host);
  stack = host.querySelector(".stack")!;
  field = host.querySelector("textarea")!;
  log = host.querySelector(".log")!;
});
afterEach(() => {
  host.remove();
  vi.restoreAllMocks();
});

const add = (html: string): HTMLElement => {
  const before = stack.children.length;
  stack.insertAdjacentHTML("beforeend", html);
  return stack.children[before] as HTMLElement;
};
const fill = (count: number) => Array.from({ length: count }, (_, i) => add(`<div class="other" data-role="assistant">${i}</div>`));
const you = (text: string) => `<div class="you" data-role="user"><p>${text}</p></div>`;
const OPTIONS: MessageFlightOptions = { bubble: "p" };
const send = (text: string, more = "") => {
  field.value = text;
  flyMessage(field, OPTIONS);
  field.value = "";
  return add(you(text) + more).querySelector("p")!;
};
const copies = () => [...host.querySelectorAll<HTMLElement>(".chat > div[aria-hidden] > *")];
const firstLetter = (element: Element) => {
  const range = document.createRange();
  range.setStart(element.firstChild!, 0);
  range.setEnd(element.firstChild!, 1);
  const { left, top, height } = range.getBoundingClientRect();
  return [left, top + height / 2];
};
const freeze = (ms: number) =>
  document.getAnimations().forEach((animation) => {
    animation.pause();
    animation.currentTime = ms;
  });
const near = (a: number[], b: number[], slack = 1) => a.forEach((value, i) => expect(Math.abs(value - b[i]!), `${a} ~ ${b}`).toBeLessThanOrEqual(slack));

it("black text is black on its way, also where the text around the field has another colour", async () => {
  fill(2);
  field.style.color = "rgb(0, 0, 0)";
  field.parentElement!.style.color = "rgb(200, 0, 0)";
  send("Hello there");
  await micro();
  freeze(0);
  expect(getComputedStyle(copies()[0]!).color).toBe("rgb(0, 0, 0)");
  document.getAnimations().forEach((animation) => animation.play());
  await vi.waitFor(() => expect(copies()).toEqual([]), 2000);
  field.style.color = field.parentElement!.style.color = "";
});

it("starts on the letters that were typed and ends in the bubble", async () => {
  fill(2);
  const { left, top } = field.getBoundingClientRect();
  const bubble = send("Hello there");
  await micro();
  freeze(0);
  const [copy] = copies();
  near(firstLetter(copy!), [left + 11, top + 11 + 10]);
  expect(getComputedStyle(copy!).color).toBe("rgb(10, 10, 10)");
  expect(getComputedStyle(bubble).opacity).toBe("0");
  freeze(300);
  expect(getComputedStyle(copy!).color).toBe("rgb(255, 255, 255)");
  document.getAnimations().forEach((animation) => animation.play());
  await vi.waitFor(() => expect(copies()).toEqual([]), 2000);
  expect(bubble.getAttribute("style") || "").toBe("");
  expect(host.querySelector(".chat")!.children.length).toBe(3);
});

it("the conversation starts where it was and moves up with the bubble", async () => {
  const rows = fill(8);
  const before = rows[7]!.getBoundingClientRect().top;
  const bubble = send("Hello there", `<div class="other" data-role="assistant" id="answer"></div>`);
  await micro();
  freeze(0);
  near([rows[7]!.getBoundingClientRect().top], [before]);
  const { left, top } = field.getBoundingClientRect();
  near(firstLetter(copies()[0]!), [left + 11, top + 21]);
  // The answer that came with it is not there yet.
  expect(getComputedStyle(host.querySelector("#answer")!).opacity).toBe("0");
  freeze(5000);
  near([rows[7]!.getBoundingClientRect().top], [before - 46 - 70]);
  const [a, b] = [copies()[0]!.getBoundingClientRect(), bubble.getBoundingClientRect()];
  near([a.left, a.top, a.width, a.height], [b.left, b.top, b.width, b.height]);
});

it("the line under your last message stays where it is and moves down under the next one", async () => {
  fill(8);
  const withLine = (text: string) =>
    `<div class="you" data-role="user"><p>${text}</p><small data-message-line style="line-height:18px">18:04, Sent</small></div>`;
  const last = add(withLine("One"));
  const old = last.querySelector("small")!;
  const before = old.getBoundingClientRect().top;
  field.value = "Two";
  flyMessage(field, OPTIONS);
  old.remove();
  const line = add(withLine("Two")).querySelector("small")!;
  await micro();
  freeze(0);
  near([line.getBoundingClientRect().top], [before]);
  expect(getComputedStyle(line).opacity).toBe("1");
  freeze(5000);
  near([line.getBoundingClientRect().top], [line.previousElementSibling!.getBoundingClientRect().bottom]);
});

it("a message that begins a group brings its line with it", async () => {
  add(you("One"));
  field.value = "Three";
  flyMessage(field, OPTIONS);
  const status = add(`<div class="you" data-role="user" data-group-start><p>Three</p><small data-message-line>18:30</small></div>`).querySelector("small")!;
  await micro();
  freeze(0);
  expect(getComputedStyle(status).opacity).toBe("0");
});

it("a text that breaks differently in the bubble goes over into it", async () => {
  const text = "One two three four five six seven";
  send(text);
  await micro();
  freeze(0);
  const typed = copies()[0]!.lastElementChild as HTMLElement;
  expect(typed.textContent).toBe(text);
  const { left, top } = field.getBoundingClientRect();
  near(firstLetter(typed), [left + 11, top + 21]);
  expect(getComputedStyle(typed).opacity).toBe("1");
  freeze(200);
  expect(getComputedStyle(typed).opacity).toBe("0");
});

it("flies from the text of a button, and from the middle of anything else", async () => {
  const button = host.querySelector("button")!;
  flyMessage(button, OPTIONS);
  add(you("Hello there"));
  await micro();
  freeze(0);
  near(firstLetter(copies()[0]!), firstLetter(button));
  freeze(5000);
  document.getAnimations().forEach((animation) => animation.finish());
  await vi.waitFor(() => expect(copies()).toEqual([]));
  flyMessage(field, OPTIONS);
  add(you("A recording"));
  await micro();
  freeze(0);
  const [a, b] = [copies()[0]!.getBoundingClientRect(), field.getBoundingClientRect()];
  near([a.left + a.width / 2, a.top + a.height / 2], [b.left + b.width / 2, b.top + b.height / 2]);
});

it("two in a row: the first goes on to its new place", async () => {
  fill(8);
  const first = send("Hello there");
  await micro();
  await sleep(120);
  const seen = copies()[0]!.getBoundingClientRect().top;
  const second = send("And one more");
  await micro();
  expect(copies().length).toBe(2);
  expect(Math.abs(copies()[0]!.getBoundingClientRect().top - seen)).toBeLessThan(24);
  document.getAnimations().forEach((animation) => animation.pause());
  freeze(5000);
  near([copies()[0]!.getBoundingClientRect().top], [first.getBoundingClientRect().top]);
  near([copies()[1]!.getBoundingClientRect().top], [second.getBoundingClientRect().top]);
});

it("follows its place when the conversation grows below it", async () => {
  fill(8);
  const bubble = send("Hello there");
  await micro();
  add(`<div class="other"></div>`);
  await sleep(60);
  freeze(5000);
  near([copies()[0]!.getBoundingClientRect().top], [bubble.getBoundingClientRect().top]);
});

it("waits for a message that comes late, not for one of somebody else, and gives up in the end", async () => {
  field.value = "Hello there";
  flyMessage(field, { ...OPTIONS, patience: 150 });
  add(`<div class="other" data-role="assistant"></div>`);
  await sleep(60);
  expect(copies().length).toBe(0);
  add(you("Hello there"));
  await micro();
  expect(copies().length).toBe(1);
  document.getAnimations().forEach((animation) => animation.finish());
  await vi.waitFor(() => expect(copies()).toEqual([]));
  flyMessage(field, { ...OPTIONS, patience: 20 });
  await sleep(60);
  add(you("Too late"));
  const off = flyMessage(field, OPTIONS);
  off();
  add(you("Called off"));
  await micro();
  expect(copies().length).toBe(0);
});

it("a message that was not sent does not lend its place to the next one", async () => {
  flyMessage(host.querySelector("button"), OPTIONS);
  send("Something else");
  await micro();
  freeze(0);
  near(firstLetter(copies()[0]!), [field.getBoundingClientRect().left + 11, field.getBoundingClientRect().top + 21]);
});

it("starts at the right in a right-to-left chat", async () => {
  host.querySelector<HTMLElement>(".chat")!.dir = "rtl";
  const text = "שלום לך";
  send(text);
  await micro();
  freeze(0);
  const range = document.createRange();
  range.selectNodeContents(copies()[0]!);
  near([range.getBoundingClientRect().right], [field.getBoundingClientRect().right - 11]);
});

it("goes to the end of the conversation, also without motion", async () => {
  fill(12);
  log.scrollTop = -400;
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const bubble = send("Hello there");
  await micro();
  vi.unstubAllGlobals();
  expect(copies().length).toBe(0);
  expect(log.scrollTop).toBe(0);
  expect(bubble.style.opacity).toBe("");
});

it("makes room for a message of somebody else: nothing jumps, it pops in", async () => {
  const rows = fill(8);
  const last = add(`<div class="you" data-role="user"><p>One</p><small data-message-line style="line-height:18px">18:04, Sent</small></div>`);
  add(`<div class="other" data-role="assistant">later</div>`);
  const line = last.querySelector("small")!;
  const tops = () => [rows[7]!, last, stack.children[9]!].map((row) => row.getBoundingClientRect().top);
  const [before, stood] = [tops(), line.getBoundingClientRect().top];
  makeRoom(log, OPTIONS);
  line.remove();
  const answer = add(`<div class="other" data-role="assistant">new</div>`);
  await micro();
  freeze(0);
  // The row under the line that went away starts where it was too.
  near(tops(), before);
  expect(getComputedStyle(answer).opacity).toBe("0");
  // The line fades where it stood, outside the scroller.
  const [ghost] = copies();
  expect(ghost!.textContent).toBe("18:04, Sent");
  near([ghost!.getBoundingClientRect().top], [stood]);
  document.getAnimations().forEach((animation) => animation.finish());
  await vi.waitFor(() => expect(copies()).toEqual([]));
  near([answer.getBoundingClientRect().bottom], [log.getBoundingClientRect().bottom - 10]);
});

it("leaves somebody who reads further up where they are", async () => {
  fill(8);
  log.scrollTop = -120;
  expect(log.scrollTop).toBeLessThan(-1);
  makeRoom(log, OPTIONS);
  add(`<div class="other" data-role="assistant">new</div>`);
  await micro();
  expect(document.getAnimations()).toEqual([]);
  expect(log.scrollTop).toBeLessThan(-1);
});

it("a flight and an answer at the same time", async () => {
  fill(8);
  const bubble = send("Hello there");
  await micro();
  freeze(100);
  const was = copies()[0]!.getBoundingClientRect().top;
  makeRoom(log, OPTIONS);
  add(`<div class="other" data-role="assistant">new</div>`);
  await micro();
  near([copies()[0]!.getBoundingClientRect().top], [was], 2);
  document.getAnimations().forEach((animation) => animation.finish());
  await vi.waitFor(() => expect(copies()).toEqual([]));
  expect(bubble.style.opacity).toBe("");
});

it("waits for the message: marks a framework puts into the page first are not it", async () => {
  fill(8);
  makeRoom(log, OPTIONS);
  stack.append(document.createComment("for"), document.createTextNode(""));
  await micro();
  const answer = add(`<div class="other" data-role="assistant">new</div>`);
  await micro();
  freeze(0);
  expect(getComputedStyle(answer).opacity).toBe("0");
});

for (const direction of ["ltr", "rtl"])
  it(`lines that stand beside the field fly into the bubble with it, ${direction}`, async () => {
    fill(8);
    host.dir = direction;
    const box = document.createElement("div");
    box.innerHTML = `<p style="margin:0;padding:0 24px;font:700 12px/16px monospace" data-flight-line="author">Dario</p>
      <p style="margin:0;padding:0 24px;font:14px/20px monospace;color:rgb(90,90,90)" data-flight-line="text">I can bring the big pot, it holds a lot</p>
      <p style="visibility:hidden" data-flight-line="hidden">x</p>`;
    field.before(box);
    const from = [...box.children].map(firstLetter);
    field.value = "Yes please";
    flyMessage(field, { ...OPTIONS, bubble: ".b", text: ".t" });
    field.value = "";
    const message =
      add(`<div class="you" data-role="user"><div class="b" style="width:180px;background:rgb(0,0,200);color:#fff"><section style="background:rgb(0,0,90);padding:6px 10px">
      <p style="margin:0;padding:0;background:none;font:700 12px/16px monospace" data-flight-line="author">Dario</p>
      <p style="margin:0;padding:0;background:none;font:12px/16px monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-flight-line="text">I can bring the big pot, it holds a lot</p>
      <p data-flight-line="hidden">x</p></section><div class="t">Yes please</div></div></div>`);
    await micro();
    freeze(0);
    const letters = (root: ParentNode) => ["author", "text"].map((name) => firstLetter(root.querySelector(`[data-flight-line=${name}]`)!));
    const [copy] = copies();
    const there = letters(copy!);
    // A letter in the first line of a right to left text is the leftmost one too: only its right end is compared by the flight.
    if (direction === "ltr") there.forEach((at, i) => near(at, from[i]!));
    else there.forEach((at, i) => near([at[1]!], [from[i]![1]!]));
    // They are read from the first frame on, and only once: the box beside the field does not show them any more.
    const line = copy!.querySelector<HTMLElement>("[data-flight-line=text]")!;
    expect(getComputedStyle(line).color).toBe("rgb(90, 90, 90)");
    expect(getComputedStyle(line.parentElement!).opacity).toBe("1");
    expect(getComputedStyle(box.children[1]!).opacity).toBe("0");
    expect(getComputedStyle(copy!.querySelector("[data-flight-line=hidden]")!).opacity).toBe("0");
    freeze(5000);
    letters(copy!).forEach((at, i) => near(at, letters(message)[i]!));
    document.getAnimations().forEach((animation) => animation.finish());
    await vi.waitFor(() => expect(copies()).toEqual([]));
    expect(getComputedStyle(box.children[1]!).opacity).toBe("1");
  });

it("files sent with the text fly from beside the field to their places in the message", async () => {
  fill(2);
  const file = (name: string) =>
    `<span data-flight-piece="${name}" style="display:inline-block;flex:none;width:140px;height:32px;background:#eee">${name}</span>`;
  const composer = document.createElement("div");
  composer.innerHTML = `<div data-flight-row style="display:flex;width:300px;overflow-x:auto">${file("a.pdf")}${file("b.png")}${file("c.csv")}</div>`;
  field.before(composer);
  composer.append(field);
  const row = composer.firstElementChild as HTMLElement;
  const starts = [...row.children].map((element) => element.getBoundingClientRect().left);
  const { top } = row.getBoundingClientRect();
  field.value = "Look";
  flyMessage(composer, OPTIONS);
  field.value = "";
  row.replaceChildren();
  const message = add(`<div class="you" data-role="user"><div class="files">${file("a.pdf")}${file("b.png")}${file("c.csv")}</div><p>Look</p></div>`);
  await micro();
  freeze(0);
  const lifted = copies().filter((copy) => copy.dataset.flightPiece);
  expect(lifted.map((copy) => copy.dataset.flightPiece)).toEqual(["a.pdf", "b.png"]);
  lifted.forEach((copy, i) => {
    const rect = copy.getBoundingClientRect();
    near([rect.left, rect.top], [starts[i]!, top]);
  });
  // The third one was out of sight: it comes from the side, in its place.
  const [a, , c] = [...message.querySelectorAll<HTMLElement>("[data-flight-piece]")];
  expect(a!.style.opacity).toBe("0");
  expect(getComputedStyle(c!).opacity).toBe("0");
  expect(row.hasAttribute("data-flown")).toBe(true);
  document.getAnimations().forEach((animation) => animation.play());
  await vi.waitFor(() => expect(copies()).toEqual([]), 2000);
  expect(a!.style.opacity).toBe("");
  await vi.waitFor(() => expect(row.hasAttribute("data-flown")).toBe(false), 1000);
});
