// `@rivetjs/cdk/promo-code` in Chromium: opening and closing, one question for each try, answers of every kind, late ones, removal,
// amounts, keys.
import { afterEach, describe, expect, it } from "vitest";
import { attachPromoCode, type PromoAnswer, type PromoCodeOptions } from "../promo-code/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

/** A question that is answered by hand. */
const question = () => {
  const asked: { code: string; answer: (answer: PromoAnswer) => void; fail: (error: Error) => void }[] = [];
  return {
    asked,
    onApply: (code: string) => new Promise<PromoAnswer>((answer, fail) => void asked.push({ code, answer, fail })),
  };
};

function mount(options: Partial<PromoCodeOptions> = {}) {
  host = document.createElement("div");
  host.innerHTML = `<style>[data-promo-pill]{display:block;position:relative;width:180px;height:52px}
[data-state=editing] [data-promo-pill],[data-state=checking] [data-promo-pill]{width:360px}[data-state=accepted] [data-promo-pill]{width:140px}</style>
<form><div data-promo-code data-state="idle"><label data-promo-pill><span data-promo-skin style="position:absolute;inset:0"></span><input data-promo-input name="promo"><span data-promo-text></span>
<span data-promo-end><button type="button" data-promo-apply inert>Apply</button><button type="button" data-promo-remove inert>Remove</button></span></label>
<p data-promo-note></p><dl><div><dd data-line="sum">€90.00</dd></div><div data-promo-discount hidden><dt data-promo-name></dt><dd data-promo-off></dd></div>
<div><dd data-line="total">€90.00</dd></div></dl><div role="status" data-promo-status></div></div><button>Send</button></form>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-promo-code]")!;
  const answers: [string, PromoAnswer | null][] = [];
  const removed: string[] = [];
  const promo = attachPromoCode(root, {
    onApply: () => null,
    onRemove: (code) => void removed.push(code),
    onAnswer: (code, answer) => void answers.push([code, answer]),
    formatAmount: (amount) => `−€${(amount / 100).toFixed(2)}`,
    isSilent: true,
    checkingText: "Checking",
    acceptedText: (code, amount) => `${code} accepted ${amount}`,
    removedText: "Removed",
    failedText: () => "No connection",
    removeFailedText: () => "Still there",
    ...options,
  });
  detach = () => promo.destroy();
  const get = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-promo-${name}]`)!;
  return { root, promo, answers, removed, get, input: get<HTMLInputElement>("input"), note: get("note"), status: get("status"), row: get("discount") };
}
const type = (input: HTMLInputElement, text: string) => {
  input.focus();
  input.value = text;
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
};
const key = (element: HTMLElement, name: string) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  return event;
};
const TEN: PromoAnswer = { status: "accepted", amount: 1000 };

describe("the pill", () => {
  it("opens when the field gets focus and closes again when it is left empty", async () => {
    const { root, promo, input } = mount();
    input.focus();
    expect(promo.state).toBe("editing");
    expect(root.dataset.state).toBe("editing");
    input.blur();
    await sleep(200);
    expect(promo.state).toBe("idle");
    type(input, "abc");
    input.blur();
    await sleep(200);
    expect(promo.state).toBe("editing");
  });

  it("moves its surface and its buttons, and leaves nothing behind", async () => {
    const { input, get } = mount();
    input.focus();
    await sleep(60);
    expect(get("skin").style.width).toBe("360px");
    await sleep(900);
    expect(get("skin").getAttribute("style")).not.toMatch(/clip-path|width/);
    expect(get("end").style.transform).toBe("");
  });

  it("writes codes in capitals, without spaces, with the caret where it was", () => {
    const { input } = mount();
    input.focus();
    input.value = " sp ring";
    input.setSelectionRange(3, 3);
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste" }));
    expect(input.value).toBe("SPRING");
    expect(input.selectionStart).toBe(2);
  });

  it("Escape closes it, and only an open one", async () => {
    const { promo, input } = mount();
    let outside = 0;
    host!.addEventListener("keydown", () => outside++);
    type(input, "abc");
    expect(key(input, "Escape").defaultPrevented).toBe(true);
    expect(promo.state).toBe("idle");
    expect(outside).toBe(0);
    key(input, "Escape");
    expect(outside).toBe(1);
    await sleep(220);
    expect(input.value).toBe("");
  });
});

describe("answers", () => {
  it("asks once, waits, and shows the discount", async () => {
    const { asked, onApply } = question();
    const { root, promo, input, get, row, status, answers } = mount({ onApply });
    type(input, "spring");
    let sent = 0;
    host!.querySelector("form")!.addEventListener("submit", (event) => (event.preventDefault(), sent++));
    key(input, "Enter");
    key(input, "Enter");
    get("apply").click();
    promo.apply();
    expect(sent).toBe(0);
    expect(asked.map(({ code }) => code)).toEqual(["SPRING"]);
    expect(promo.state).toBe("checking");
    expect(input.readOnly).toBe(true);
    expect(status.textContent).toBe("Checking");
    asked[0]!.answer(TEN);
    await sleep(50);
    // Not a flash.
    expect(promo.state).toBe("checking");
    await sleep(400);
    expect(promo.state).toBe("accepted");
    expect(answers).toEqual([["SPRING", TEN]]);
    expect(status.textContent).toBe("SPRING accepted −€10.00");
    await sleep(200);
    expect(row.hidden).toBe(false);
    expect(get("name").textContent).toBe("SPRING");
    expect(get("off").textContent).toBe("−€10.00");
    expect(root.dataset.note).toBeUndefined();
    expect(get("apply").inert).toBe(true);
    expect(get("remove").inert).toBe(false);
  });

  it("an accepted code is text: no field in sight or in the tab order, the form still gets it", async () => {
    const { promo, input, get } = mount({ onApply: () => TEN });
    type(input, "spring");
    key(input, "Enter");
    expect(input.hidden).toBe(true);
    expect(get("text").textContent).toBe("SPRING");
    // The keyboard goes on to the one thing that can be pressed.
    expect(document.activeElement).toBe(get("remove"));
    get("pill").click();
    input.focus();
    expect(document.activeElement).toBe(get("remove"));
    expect(new FormData(host!.querySelector("form")!).get("promo")).toBe("SPRING");
    key(get("remove"), "Enter");
    get("remove").click();
    expect(promo.state).toBe("idle");
    expect(input.hidden).toBe(false);
    expect(document.activeElement).toBe(input);
    await sleep(220);
    expect(get("text").textContent).toBe("");
    expect(input.value).toBe("");
  });

  it("the app takes an accepted code back: the field is there again, with the code and the keyboard", () => {
    const { promo, input, get } = mount({ onApply: () => TEN });
    type(input, "spring");
    key(input, "Enter");
    promo.show("SPRING", { status: "waiting", reason: "One more shirt" });
    expect(promo.state).toBe("editing");
    expect(input.hidden).toBe(false);
    expect(input.value).toBe("SPRING");
    expect(document.activeElement).toBe(input);
    expect(get("remove").inert).toBe(true);
  });

  it("leaves the focus alone when it is somewhere else", () => {
    const { promo } = mount();
    const other = host!.querySelector<HTMLElement>("form > button")!;
    other.focus();
    promo.show("SPRING", TEN);
    expect(promo.state).toBe("accepted");
    expect(document.activeElement).toBe(other);
  });

  it("an answer that is known at once is shown at once", () => {
    const { promo, input } = mount({ onApply: () => TEN });
    type(input, "now");
    key(input, "Enter");
    expect(promo.state).toBe("accepted");
  });

  it("refused: the reason, the field stays ready, typing takes the reason away", async () => {
    const { root, promo, input, note, status } = mount({ onApply: () => ({ status: "refused", reason: "It has ended." }) });
    type(input, "old");
    key(input, "Enter");
    expect(promo.state).toBe("editing");
    expect(root.dataset.note).toBe("refused");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.value).toBe("OLD");
    expect(status.textContent).toBe("It has ended.");
    await sleep(800);
    expect(note.textContent).toBe("It has ended.");
    type(input, "olda");
    expect(root.dataset.note).toBeUndefined();
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("waiting is not an error, and starts to work when the app says so", async () => {
    const { root, promo, input, row } = mount({ onApply: () => ({ status: "waiting", reason: "€10 more" }) });
    type(input, "more");
    key(input, "Enter");
    expect(root.dataset.note).toBe("waiting");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    promo.show("MORE", TEN);
    expect(promo.state).toBe("accepted");
    await sleep(200);
    expect(row.hidden).toBe(false);
    promo.show("MORE", { status: "waiting", reason: "€2 more" });
    expect(promo.state).toBe("editing");
    expect(root.dataset.note).toBe("waiting");
    await sleep(600);
    expect(row.hidden).toBe(true);
  });

  it("no answer: the code stays and can be sent again", async () => {
    const { asked, onApply } = question();
    const { root, promo, input, answers } = mount({ onApply });
    type(input, "code");
    key(input, "Enter");
    asked[0]!.fail(new Error("offline"));
    await sleep(420);
    expect(promo.state).toBe("editing");
    expect(root.dataset.note).toBe("failed");
    expect(input.value).toBe("CODE");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(answers).toEqual([]);
    key(input, "Enter");
    expect(asked.length).toBe(2);
  });

  it("an answer that comes after the app has decided is not listened to", async () => {
    const { asked, onApply } = question();
    const { promo, input, answers } = mount({ onApply });
    type(input, "late");
    key(input, "Enter");
    detach!();
    asked[0]!.answer(TEN);
    await sleep(420);
    expect(promo.state).toBe("checking");
    expect(answers).toEqual([]);
  });
});

describe("removal", () => {
  it("takes the code away at once and reports it", async () => {
    const { promo, input, get, removed, answers, row, status } = mount({ onApply: () => TEN });
    type(input, "ten");
    key(input, "Enter");
    await sleep(500);
    get("remove").click();
    expect(promo.state).toBe("idle");
    expect(removed).toEqual(["TEN"]);
    expect(answers.at(-1)).toEqual(["", null]);
    expect(status.textContent).toBe("Removed");
    await sleep(700);
    expect(row.hidden).toBe(true);
    expect(input.value).toBe("");
  });

  it("brings it back when the app could not", async () => {
    const { root, promo, input, get, answers, row } = mount({ onApply: () => TEN, onRemove: () => Promise.reject(new Error("offline")) });
    type(input, "ten");
    key(input, "Enter");
    await sleep(500);
    get("remove").click();
    await sleep(60);
    expect(promo.state).toBe("accepted");
    expect(input.value).toBe("TEN");
    expect(answers.at(-1)).toEqual(["TEN", TEN]);
    expect(root.dataset.note).toBe("failed");
    await sleep(600);
    expect(row.hidden).toBe(false);
    expect(row.style.opacity).toBe("");
  });
});

describe("amounts", () => {
  it("change after the answer, never while it is being asked", async () => {
    const { asked, onApply } = question();
    const { promo, input, root } = mount({ onApply });
    const total = root.querySelector<HTMLElement>("[data-line=total]")!;
    type(input, "ten");
    key(input, "Enter");
    promo.line(total, "€80.00", 8000);
    await sleep(30);
    expect(total.textContent).toBe("€90.00");
    asked[0]!.answer(TEN);
    await sleep(1800);
    expect(total.textContent).toBe("€80.00");
    promo.line(total, "Free", 0);
    await sleep(700);
    expect(total.textContent).toBe("Free");
  });

  it("words wait for their turn like digits do", async () => {
    const { input, root } = mount({
      onApply: () => TEN,
      onAnswer: () => attachPromoCode(root, {} as PromoCodeOptions).line(root.querySelector<HTMLElement>("[data-line=sum]")!, "Free", 0),
    });
    const sum = root.querySelector<HTMLElement>("[data-line=sum]")!;
    type(input, "ten");
    key(input, "Enter");
    await sleep(60);
    expect(sum.textContent).toBe("€90.00");
    await sleep(1000);
    expect(sum.textContent).toBe("Free");
  });
});

describe("a code that nobody typed", () => {
  it("is asked about from the closed pill, once, and leaves the focus where it is", async () => {
    const { asked, onApply } = question();
    const { promo, input, answers } = mount({ onApply });
    const chip = host!.querySelector<HTMLElement>("form > button")!;
    chip.focus();
    promo.apply("spring 10");
    promo.apply("other");
    promo.apply();
    expect(asked.map(({ code }) => code)).toEqual(["SPRING10"]);
    expect([promo.state, input.value]).toEqual(["checking", "SPRING10"]);
    asked[0]!.answer({ status: "refused", reason: "Not today" });
    await sleep(420);
    expect(promo.state).toBe("editing");
    expect(document.activeElement).toBe(chip);
    promo.apply("ten");
    expect(asked[1]!.code).toBe("TEN");
    asked[1]!.answer(TEN);
    await sleep(420);
    expect(promo.state).toBe("accepted");
    expect(answers.at(-1)).toEqual(["TEN", TEN]);
  });

  it("takes the place of an accepted one, which stays when no answer came", async () => {
    const { asked, onApply } = question();
    const { root, promo, input, get, row, removed } = mount({ onApply });
    promo.show("TEN", TEN);
    await sleep(300);
    promo.apply("TEN");
    expect(asked.length).toBe(0);
    promo.apply("twenty");
    expect(promo.state).toBe("checking");
    asked[0]!.fail(new Error("offline"));
    await sleep(420);
    expect([promo.state, input.value, root.dataset.note, row.hidden]).toEqual(["accepted", "TEN", "failed", false]);
    promo.apply("twenty");
    asked[1]!.answer({ status: "accepted", amount: 2000 });
    await sleep(1200);
    expect([get("name").textContent, get("off").textContent, get("text").textContent]).toEqual(["TWENTY", "−€20.00", "TWENTY"]);
    expect(removed).toEqual([]);
  });

  it("does nothing while it is disabled, and what the app says is still shown", () => {
    let asked = 0;
    const { promo } = mount({ onApply: () => (asked++, TEN), isDisabled: true });
    promo.apply("ten");
    promo.open();
    expect([promo.state, asked]).toEqual(["idle", 0]);
    promo.show("TEN", TEN);
    promo.remove();
    expect(promo.state).toBe("accepted");
  });
});

describe("parts", () => {
  const options = {
    onApply: () => TEN,
    checkingText: "",
    acceptedText: (code: string) => `${code} accepted`,
    removedText: "",
    failedText: () => "",
    removeFailedText: () => "",
  };
  it("may all be missing", async () => {
    host = document.createElement("div");
    host.innerHTML = `<div data-promo-code data-state="idle"><p data-promo-discount hidden><b data-promo-name></b></p><i role="status" data-promo-status></i></div>`;
    document.body.append(host);
    const root = host.firstElementChild as HTMLElement;
    const promo = attachPromoCode(root, { ...options, isSilent: true });
    detach = () => promo.destroy();
    promo.apply("ten");
    expect(promo.state).toBe("accepted");
    await sleep(200);
    expect(root.textContent).toBe("TENTEN accepted");
    promo.open();
    promo.remove();
    expect(promo.state).toBe("idle");
  });

  it("are found when they come later", async () => {
    const { promo, root, get } = mount({ onApply: () => ({ status: "refused", reason: "Over" }) });
    get("note").remove();
    get("apply").remove();
    const note = document.createElement("p");
    note.dataset.promoNote = "";
    root.append(note);
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.promoApply = "";
    get("end").append(button);
    get<HTMLInputElement>("input").focus();
    get<HTMLInputElement>("input").value = "old";
    button.click();
    expect(root.dataset.note).toBe("refused");
    await sleep(700);
    expect(note.textContent).toBe("Over");
    expect(promo.state).toBe("editing");
  });

  it("give way to a handler of the app that said no", () => {
    let asked = 0;
    const { get, input, promo } = mount({ onApply: () => (asked++, TEN) });
    type(input, "ten");
    get("apply").addEventListener("click", (event) => event.preventDefault(), { once: true });
    get("apply").click();
    input.addEventListener("keydown", (event) => event.preventDefault(), { once: true });
    key(input, "Enter");
    expect([asked, promo.state]).toEqual([0, "editing"]);
    get("apply").click();
    expect(asked).toBe(1);
  });

  it("tells the app why, and measures the button at the end", async () => {
    const notes: unknown[] = [];
    const { input, get } = mount({ onApply: () => ({ status: "waiting", reason: "€10 more" }), onNote: (kind, reason) => void notes.push([kind, reason]) });
    get("apply").style.width = "96px";
    type(input, "ten");
    expect(get("pill").style.getPropertyValue("--promo-code-end")).toBe("96px");
    key(input, "Enter");
    type(input, "tens");
    expect(notes).toEqual([
      ["waiting", "€10 more"],
      [null, ""],
    ]);
  });
});

describe("an app that was faster than the code", () => {
  it("shows an answer that was there before it", () => {
    const { promo, input, note } = mount({ answer: TEN });
    expect(promo.state).toBe("idle");
    promo.show("SPRING", TEN);
    expect(promo.state).toBe("accepted");
    expect(input.value).toBe("SPRING");
    const refused: PromoAnswer = { status: "refused", reason: "Over" };
    promo.show("SPRING", refused);
    expect(note.textContent).toContain("Over");
  });
});
