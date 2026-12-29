// Ported from react-aria-components test/ColorArea.test.js (react-spectrum, Apache-2.0, © Adobe).
// Changes: `render` from `@rivetjs/runtime/testing` (Chromium); queries via `@testing-library/dom` `within(container)`;
// `className` → `class` (render props are accessors: `isFocusVisible()`); `jest.fn` → `vi.fn`;
// `userEvent.setup({ delay: null, pointerMap })` → `userEvent.setup()`; default classes `rv-ColorArea` / `rv-ColorThumb`;
// "should support dragging state": `fireEvent.mouseDown/mouseUp` → `pointerdown` on the thumb / `pointerup` on window
// (Chromium has PointerEvent, so upstream's mouse fallback path is not taken; jsdom has none).
// Skipped: "should support custom render function" (now in the render-*.browser.test.tsx files).
// Rivet additions: touch (scroll past, tap on lift, sideways pull), the edge inset, several colors (`values`, `soloIndex`), two-way Signal `value`, onChange / onChangeEnd on drag, keyboard arrows, hidden form inputs (xName / yName).
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import "@rivetjs/testing/jest-dom";
import { signal } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { within } from "@testing-library/dom";
import { userEvent } from "@testing-library/user-event";
import { ColorArea, ColorAreaContext, ColorAreaLine, type ColorAreaProps } from "../color-area/index.tsx";
import { ColorThumb, type ColorThumbProps } from "../color-thumb/index.tsx";
import { parseColor, type Color } from "../color/index.ts";

afterEach(cleanup);

function TestColorArea(props: { sliderProps?: Partial<ColorAreaProps>; thumbProps?: ColorThumbProps }) {
  return (
    <ColorArea defaultValue="rgb(255, 0, 0)" xChannel="red" yChannel="green" {...props.sliderProps}>
      <ColorThumb {...props.thumbProps} />
    </ColorArea>
  );
}

const renderColorArea = (sliderProps?: Partial<ColorAreaProps>, thumbProps?: ColorThumbProps) => {
  const { container } = render(() => <TestColorArea sliderProps={sliderProps} thumbProps={thumbProps} />);
  return within(container as HTMLElement);
};

const pointer = (type: string, target: EventTarget, init: PointerEventInit = {}) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, isPrimary: true, ...init }));

const rgb = (list: readonly (string | Color)[]) => list.map((c) => (typeof c === "string" ? parseColor(c) : c).toString("rgb"));

describe("ColorArea", () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeAll(() => {
    user = userEvent.setup();
  });

  it("should render a color area with default class", () => {
    const { getByRole } = renderColorArea();
    const group = getByRole("group");
    expect(group).toHaveAttribute("class", "rv-ColorArea");
    expect(group.querySelector(".rv-ColorThumb")).toBeInTheDocument();
  });

  // Rivet: the thumb lists the keys its keydown handles in `data-rk` (a cold key must not step the native range inputs).
  it("lists the thumb keys in data-rk", () => {
    const { getByRole } = renderColorArea();
    expect(getByRole("group").querySelector(".rv-ColorThumb")).toHaveAttribute("data-rk", "ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End");
  });

  it("should render a slider with custom class", () => {
    const { getByRole } = renderColorArea({ class: "test" });
    const group = getByRole("group");
    expect(group).toHaveAttribute("class", "test");
  });

  it("should support DOM props", () => {
    const { getByRole } = renderColorArea({ "data-foo": "bar" }, { "data-bar": "foo" });
    const group = getByRole("group");
    expect(group).toHaveAttribute("data-foo", "bar");
    expect(group.querySelector(".rv-ColorThumb")).toHaveAttribute("data-bar", "foo");
  });

  // RAC custom render function: covered in the render-*.browser.test.tsx files.

  it("should support render props", () => {
    const { container } = render(() => (
      <ColorArea isDisabled defaultValue="rgb(255, 0, 0)" xChannel="red" yChannel="green">
        {({ isDisabled }) => (
          <div class={isDisabled() ? "disabled" : ""} data-testid="wrapper">
            <ColorThumb />
          </div>
        )}
      </ColorArea>
    ));
    expect(within(container as HTMLElement).getByTestId("wrapper")).toHaveClass("disabled");
  });

  it("should support slot", () => {
    const { container } = render(() => (
      <Provider token={ColorAreaContext} value={{ slots: { test: { "aria-label": "test" } } }}>
        <TestColorArea sliderProps={{ slot: "test" }} />
      </Provider>
    ));
    const { getByRole } = within(container as HTMLElement);
    const group = getByRole("group");
    expect(group).toHaveAttribute("slot", "test");
    expect(getByRole("slider")).toHaveAttribute("aria-label", "test, Color picker");
  });

  it("should support focus ring", async () => {
    const { getByRole } = renderColorArea({}, { class: ({ isFocusVisible }) => `thumb ${isFocusVisible() ? "focus" : ""}` });
    const slider = getByRole("slider");
    const thumb = slider.closest(".thumb")!;

    expect(thumb).not.toHaveAttribute("data-focus-visible");
    expect(thumb).not.toHaveClass("focus");

    await user.tab();
    expect(document.activeElement).toBe(slider);
    expect(thumb).toHaveAttribute("data-focus-visible", "true");
    expect(thumb).toHaveClass("focus");

    await user.tab();
    expect(thumb).not.toHaveAttribute("data-focus-visible");
    expect(thumb).not.toHaveClass("focus");
  });

  it("should support dragging state", () => {
    const { getByRole } = renderColorArea({}, { class: ({ isDragging }) => `thumb ${isDragging() ? "dragging" : ""}` });
    const thumb = getByRole("slider").closest(".thumb")!;

    expect(thumb).not.toHaveAttribute("data-dragging");
    expect(thumb).not.toHaveClass("dragging");

    pointer("pointerdown", thumb);
    expect(thumb).toHaveAttribute("data-dragging", "true");
    expect(thumb).toHaveClass("dragging");

    pointer("pointerup", thumb);
    expect(thumb).not.toHaveAttribute("data-dragging");
    expect(thumb).not.toHaveClass("dragging");
  });

  it("should support hover state", async () => {
    const hoverStartThumbSpy = vi.fn();
    const hoverChangeThumbSpy = vi.fn();
    const hoverEndThumbSpy = vi.fn();
    const { getByRole } = renderColorArea(
      {},
      {
        class: ({ isHovered }) => `thumb ${isHovered() ? "hovered" : ""}`,
        onHoverStart: hoverStartThumbSpy,
        onHoverChange: hoverChangeThumbSpy,
        onHoverEnd: hoverEndThumbSpy,
      },
    );
    const thumb = getByRole("slider").closest(".thumb")!;

    expect(thumb).not.toHaveAttribute("data-hovered");
    expect(thumb).not.toHaveClass("hovered");

    await user.hover(thumb);
    expect(thumb).toHaveAttribute("data-hovered", "true");
    expect(thumb).toHaveClass("hovered");
    expect(hoverStartThumbSpy).toHaveBeenCalledTimes(1);
    expect(hoverChangeThumbSpy).toHaveBeenCalledTimes(1);

    await user.unhover(thumb);
    expect(thumb).not.toHaveAttribute("data-hovered");
    expect(thumb).not.toHaveClass("hovered");
    expect(hoverEndThumbSpy).toHaveBeenCalledTimes(1);
    expect(hoverChangeThumbSpy).toHaveBeenCalledTimes(2);
  });

  it("should support disabled state", () => {
    const { getByRole } = renderColorArea(
      { isDisabled: true, class: ({ isDisabled }) => (isDisabled() ? "disabled" : "") },
      { class: ({ isDisabled }) => `thumb ${isDisabled() ? "disabled" : ""}` },
    );
    const wrapper = getByRole("group");
    const slider = getByRole("slider");
    const thumb = slider.closest(".thumb")!;

    expect(slider).toBeDisabled();
    expect(thumb).toHaveAttribute("data-disabled", "true");
    expect(thumb).toHaveClass("disabled");

    expect(wrapper).toHaveAttribute("data-disabled", "true");
    expect(wrapper).toHaveClass("disabled");
  });

  it("should support repeat keydown events when holding Page Up/Page Down", async () => {
    // Page Up/Down adjust the Y (green) channel; the arrow keys are handled by useMove instead. The page step is 17.
    const { getAllByRole } = renderColorArea();
    const greenSlider = getAllByRole("slider", { hidden: true })[1];

    await user.tab();
    await user.keyboard("{PageUp>3/}");
    expect(greenSlider).toHaveValue("51");

    await user.keyboard("{PageDown>3/}");
    expect(greenSlider).toHaveValue("0");
  });

  it("should support form prop", () => {
    const { getByRole } = renderColorArea({ form: "test" });
    const input = getByRole("slider");
    expect(input).toHaveAttribute("form", "test");
  });

  // Rivet additions
  it("updates a two-way Signal value from the keyboard (arrows step, Shift = page step)", async () => {
    const value = signal<string | Color>(parseColor("rgb(0, 0, 0)"));
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(() => (
      <ColorArea value={value} xChannel="red" yChannel="green" onChange={onChange} onChangeEnd={onChangeEnd} xName="red" yName="green">
        <ColorThumb />
      </ColorArea>
    ));
    const [x, y] = within(container as HTMLElement).getAllByRole("slider", { hidden: true }) as HTMLInputElement[];
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect((value() as Color).toString("rgb")).toBe("rgb(1, 0, 0)");
    expect(x!.value).toBe("1");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect((value() as Color).toString("rgb")).toBe("rgb(1, 17, 0)");
    expect(y!.value).toBe("17");
    expect(x!.name).toBe("red");
    expect(y!.name).toBe("green");
  });

  it("sets the color from a pointer press on the area and drags the thumb", () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(() => (
      <ColorArea
        defaultValue="rgb(0, 0, 0)"
        xChannel="red"
        yChannel="green"
        onChange={onChange}
        onChangeEnd={onChangeEnd}
        style={{ width: "255px", height: "255px" }}
      >
        <ColorThumb />
      </ColorArea>
    ));
    const group = within(container as HTMLElement).getByRole("group");
    const rect = group.getBoundingClientRect();
    pointer("pointerdown", group, { clientX: rect.x + 255 / 2, clientY: rect.y + 255 / 2 });
    expect(onChange).toHaveBeenCalledTimes(1);
    const first = onChange.mock.calls[0]![0] as Color;
    expect(first.getChannelValue("red")).toBe(128);
    expect(first.getChannelValue("green")).toBe(128);
    pointer("pointermove", window, { clientX: rect.x + 255, clientY: rect.y + 255 / 2 });
    const moved = onChange.mock.calls.at(-1)![0] as Color;
    expect(moved.getChannelValue("red")).toBe(255);
    pointer("pointerup", window, { clientX: rect.x + 255, clientY: rect.y + 255 / 2 });
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    expect((onChangeEnd.mock.calls[0]![0] as Color).getChannelValue("red")).toBe(255);
  });

  it("renders the gradient background and thumb position as inline styles", () => {
    const { getByRole } = renderColorArea();
    const group = getByRole("group");
    expect(group.style.background).toContain("linear-gradient");
    // Rivet: up and down belongs to the page, except on the thumb.
    expect(group.style.touchAction).toBe("pan-y");
    const thumb = group.querySelector(".rv-ColorThumb") as HTMLElement;
    expect(thumb.style.touchAction).toBe("none");
    expect(getComputedStyle(thumb).left).toBe(`${group.clientWidth}px`);
    expect(getComputedStyle(thumb).top).toBe(`${group.clientHeight}px`);
    expect(thumb.style.backgroundColor).toBe("rgb(255, 0, 0)");
  });
});

describe("ColorArea on touch", () => {
  const SIZE = 255;
  const touch = (type: string, target: EventTarget, x: number, y: number, id = 1) =>
    pointer(type, target, { pointerType: "touch", pointerId: id, clientX: x, clientY: y });
  const setup = (props: Partial<ColorAreaProps> = {}) => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(() => (
      <ColorArea
        defaultValue="rgb(0, 0, 0)"
        xChannel="red"
        yChannel="green"
        onChange={onChange}
        onChangeEnd={onChangeEnd}
        style={{ width: `${SIZE}px`, height: `${SIZE}px` }}
        {...props}
      >
        <ColorThumb />
      </ColorArea>
    ));
    const group = within(container as HTMLElement).getByRole("group");
    const box = group.getBoundingClientRect();
    return { group, thumb: group.querySelector<HTMLElement>(".rv-ColorThumb")!, onChange, onChangeEnd, x: box.x, y: box.y };
  };
  const last = (fn: ReturnType<typeof vi.fn>) => (fn.mock.calls.at(-1)![0] as Color).toString("rgb");

  it("a swipe up or down belongs to the page and changes nothing", () => {
    const { group, onChange, onChangeEnd, x, y } = setup();
    touch("pointerdown", group, x + 100, y + 100);
    expect(onChange).not.toHaveBeenCalled();
    touch("pointermove", window, x + 101, y + 112);
    touch("pointercancel", window, x + 101, y + 112);
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeEnd).not.toHaveBeenCalled();
    // The area works again afterwards.
    touch("pointerdown", group, x + 51, y + 204, 2);
    touch("pointerup", window, x + 51, y + 204, 2);
    expect(last(onChange)).toBe("rgb(51, 51, 0)");
  });

  it("a tap sends the thumb there when the finger lifts", () => {
    const { group, onChange, onChangeEnd, x, y } = setup();
    touch("pointerdown", group, x + 102, y + 51);
    expect(onChange).not.toHaveBeenCalled();
    touch("pointerup", window, x + 104, y + 51);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(last(onChange)).toBe("rgb(102, 204, 0)");
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    expect(last(onChangeEnd)).toBe("rgb(102, 204, 0)");
  });

  it("a sideways pull fetches the thumb, which then follows both ways", () => {
    const { group, thumb, onChange, onChangeEnd, x, y } = setup();
    touch("pointerdown", group, x + 100, y + 155);
    touch("pointermove", window, x + 110, y + 155);
    expect(last(onChange)).toBe("rgb(110, 100, 0)");
    expect(thumb).toHaveAttribute("data-dragging", "true");
    touch("pointermove", window, x + 150, y + 55);
    expect(last(onChange)).toBe("rgb(150, 200, 0)");
    touch("pointerup", window, x + 150, y + 55);
    expect(thumb).not.toHaveAttribute("data-dragging");
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
  });

  it("a drag taken away by the browser ends, and the next one works", () => {
    const { thumb, onChange, onChangeEnd, x, y } = setup();
    touch("pointerdown", thumb, x, y + SIZE);
    touch("pointermove", window, x + 20, y + SIZE - 30);
    expect(last(onChange)).toBe("rgb(20, 30, 0)");
    touch("pointercancel", window, x + 20, y + SIZE - 30);
    expect(thumb).not.toHaveAttribute("data-dragging");
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    touch("pointerdown", thumb, x + 20, y + SIZE - 30, 2);
    touch("pointermove", window, x + 40, y + SIZE - 30, 2);
    expect(last(onChange)).toBe("rgb(40, 30, 0)");
    touch("pointerup", window, x + 40, y + SIZE - 30, 2);
  });
});

describe("ColorArea edge inset", () => {
  it("keeps the thumb, the pointer and the gradient inside `--rv-color-area-inset`", () => {
    const onChange = vi.fn();
    const { container } = render(() => (
      <ColorArea
        defaultValue="rgb(0, 0, 0)"
        xChannel="red"
        yChannel="green"
        onChange={onChange}
        style={{ width: "275px", height: "275px", "--rv-color-area-inset": "10px" }}
      >
        <ColorThumb />
      </ColorArea>
    ));
    const group = within(container as HTMLElement).getByRole("group");
    const thumb = group.querySelector<HTMLElement>(".rv-ColorThumb")!;
    expect(getComputedStyle(thumb).left).toBe("10px");
    expect(getComputedStyle(thumb).top).toBe("265px");
    expect(getComputedStyle(group).backgroundImage).toContain("rgb(0, 0, 0) 10px");
    const box = group.getBoundingClientRect();
    // One pixel is one step: 275 - 2 × 10 = 255.
    pointer("pointerdown", group, { clientX: box.x + 110, clientY: box.y + 65 });
    expect((onChange.mock.calls.at(-1)![0] as Color).toString("rgb")).toBe("rgb(100, 200, 0)");
    pointer("pointermove", window, { clientX: box.x + 120, clientY: box.y + 65 });
    expect((onChange.mock.calls.at(-1)![0] as Color).toString("rgb")).toBe("rgb(110, 200, 0)");
    pointer("pointerup", window);
    // The rim itself stands for the outermost color.
    pointer("pointerdown", group, { clientX: box.x + 274, clientY: box.y + 1 });
    expect((onChange.mock.calls.at(-1)![0] as Color).toString("rgb")).toBe("rgb(255, 255, 0)");
    pointer("pointerup", window);
  });
});

describe("ColorArea with several colors", () => {
  const setup = (props: Partial<ColorAreaProps>) => {
    const { container } = render(() => (
      <ColorArea xChannel="red" yChannel="green" aria-label="Stop" style={{ width: "255px", height: "255px" }} {...props}>
        <ColorThumb index={0} />
        <ColorThumb index={1} />
      </ColorArea>
    ));
    const group = within(container as HTMLElement).getByRole("group");
    const box = group.getBoundingClientRect();
    return { group, thumbs: [...group.querySelectorAll<HTMLElement>(".rv-ColorThumb")], x: box.x, y: box.y };
  };

  it("a press takes the closest color and writes only that one", () => {
    const values = signal<(string | Color)[]>(["rgb(0, 0, 0)", "rgb(200, 200, 0)"]);
    const onValuesChange = vi.fn();
    const onValuesChangeEnd = vi.fn();
    const { group, thumbs, x, y } = setup({ values, onValuesChange, onValuesChangeEnd });
    expect(thumbs[1]!.style.backgroundColor).toBe("rgb(200, 200, 0)");
    pointer("pointerdown", group, { clientX: x + 180, clientY: y + 75 });
    expect(rgb(values())).toEqual(["rgb(0, 0, 0)", "rgb(180, 180, 0)"]);
    expect(onValuesChange.mock.calls.at(-1)![1]).toBe(1);
    expect(thumbs[1]).toHaveAttribute("data-dragging", "true");
    expect(thumbs[0]).not.toHaveAttribute("data-dragging");
    pointer("pointerup", window);
    expect(rgb(onValuesChangeEnd.mock.calls[0]![0])).toEqual(["rgb(0, 0, 0)", "rgb(180, 180, 0)"]);
  });

  it("two fingers hold two colors", () => {
    const values = signal<(string | Color)[]>(["rgb(50, 50, 0)", "rgb(200, 200, 0)"]);
    const { thumbs, x, y } = setup({ values });
    const at = (r: number, g: number, id: number) => ({ pointerType: "touch", pointerId: id, clientX: x + r, clientY: y + 255 - g });
    pointer("pointerdown", thumbs[0]!, at(50, 50, 1));
    pointer("pointerdown", thumbs[1]!, at(200, 200, 2));
    pointer("pointermove", window, at(60, 50, 1));
    pointer("pointermove", window, at(200, 190, 2));
    expect(rgb(values())).toEqual(["rgb(60, 50, 0)", "rgb(200, 190, 0)"]);
    pointer("pointerup", window, at(60, 50, 1));
    pointer("pointerup", window, at(200, 190, 2));
  });

  it("where dots overlap, the closest is meant, not the one on top", () => {
    const values = signal<(string | Color)[]>(["rgb(100, 100, 0)", "rgb(110, 100, 0)"]);
    const { thumbs, x, y } = setup({ values });
    pointer("pointerdown", thumbs[1]!, { clientX: x + 101, clientY: y + 155 });
    pointer("pointermove", window, { clientX: x + 91, clientY: y + 155 });
    expect(rgb(values())).toEqual(["rgb(90, 100, 0)", "rgb(110, 100, 0)"]);
    pointer("pointerup", window);
  });

  it("keys move one color; every input says which it is", async () => {
    const user = userEvent.setup();
    const values = signal<(string | Color)[]>(["rgb(0, 0, 0)", "rgb(200, 200, 0)"]);
    const { thumbs } = setup({ values });
    const inputs = thumbs.map((thumb) => thumb.querySelector("input")!);
    expect(inputs.map((input) => input.getAttribute("aria-label"))).toEqual(["Stop 1, Color picker", "Stop 2, Color picker"]);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(inputs[1]);
    await user.keyboard("{ArrowLeft}");
    expect(rgb(values())).toEqual(["rgb(0, 0, 0)", "rgb(199, 200, 0)"]);
  });

  it("soloIndex: the others rest on one, out of reach, and keep their colors", () => {
    const values = signal<(string | Color)[]>(["rgb(0, 0, 0)", "rgb(200, 200, 0)"]);
    const solo = signal<number | undefined>(undefined);
    const { container } = render(() => (
      <ColorArea values={values} soloIndex={solo()} xChannel="red" yChannel="green" style={{ width: "255px", height: "255px" }}>
        <ColorThumb index={0} />
        <ColorThumb index={1} />
      </ColorArea>
    ));
    const group = within(container as HTMLElement).getByRole("group");
    const [first, second] = [...group.querySelectorAll<HTMLElement>(".rv-ColorThumb")];
    expect(first).not.toHaveAttribute("data-merged");
    solo.set(1);
    expect(first).toHaveAttribute("data-merged", "true");
    expect(getComputedStyle(first!).left).toBe(getComputedStyle(second!).left);
    expect(first!.querySelector("input")!.disabled).toBe(true);
    const box = group.getBoundingClientRect();
    // Right where the first color would be: the only one in play comes.
    pointer("pointerdown", group, { clientX: box.x + 10, clientY: box.y + 245 });
    pointer("pointerup", window);
    expect(rgb(values())).toEqual(["rgb(0, 0, 0)", "rgb(10, 10, 0)"]);
    solo.set(undefined);
    expect(first).not.toHaveAttribute("data-merged");
    expect(getComputedStyle(first!).left).toBe("0px");
  });

  it("a dot that is alone has no number in its name, several have", () => {
    const solo = signal<number | undefined>(1);
    const { container } = render(() => (
      <ColorArea aria-label="Light" values={["rgb(0, 0, 0)", "rgb(200, 200, 0)"]} soloIndex={solo()} xChannel="red" yChannel="green">
        <ColorThumb index={0} />
        <ColorThumb index={1} />
      </ColorArea>
    ));
    const names = () => [...container.querySelectorAll(".rv-ColorThumb input:first-of-type")].map((input) => input.getAttribute("aria-label"));
    expect(names()[1]).toBe("Light, Color picker");
    solo.set(undefined);
    expect(names()).toEqual(["Light 1, Color picker", "Light 2, Color picker"]);
    solo.set(0);
    expect(names()[0]).toBe("Light, Color picker");
  });

  it('axis="x": the thumb stays in the middle, the y channel is never written, up and down step x, `valueText` is said', async () => {
    const value = signal<string | Color>("rgb(100, 40, 0)");
    const { container } = render(() => (
      <ColorArea
        aria-label="Tone"
        value={value}
        axis="x"
        xChannel="red"
        yChannel="green"
        valueText={(color) => `red ${color.getChannelValue("red")}`}
        style={{ width: "255px", height: "255px" }}
      >
        <ColorThumb />
      </ColorArea>
    ));
    const group = within(container as HTMLElement).getByRole("group");
    const box = group.getBoundingClientRect();
    pointer("pointerdown", group, { clientX: box.x + 150, clientY: box.y + 5 });
    pointer("pointerup", window);
    expect(rgb([value()])).toEqual(["rgb(150, 40, 0)"]);
    const thumb = group.querySelector<HTMLElement>(".rv-ColorThumb")!.getBoundingClientRect();
    expect(thumb.y + thumb.height / 2 - box.y).toBeCloseTo(127.5, 0);
    const [x, y] = [...group.querySelectorAll("input")];
    expect(x).not.toHaveAttribute("aria-roledescription");
    expect(y!.disabled).toBe(true);
    x!.focus();
    await userEvent.setup().keyboard("{ArrowUp}{ArrowUp}{ArrowDown}");
    expect(rgb([value()])).toEqual(["rgb(151, 40, 0)"]);
    expect(x).toHaveAttribute("aria-valuetext", "red 151");
  });

  it("defaultValues: uncontrolled; a fixed `values` list only reports", () => {
    const onValuesChange = vi.fn();
    const free = setup({ defaultValues: ["rgb(0, 0, 0)", "rgb(200, 200, 0)"], onValuesChange });
    pointer("pointerdown", free.group, { clientX: free.x + 150, clientY: free.y + 55 });
    pointer("pointerup", window);
    expect(free.thumbs[1]!.style.backgroundColor).toBe("rgb(150, 200, 0)");
    cleanup();
    const fixed = setup({ values: ["rgb(0, 0, 0)", "rgb(200, 200, 0)"], onValuesChange });
    pointer("pointerdown", fixed.group, { clientX: fixed.x + 150, clientY: fixed.y + 55 });
    pointer("pointerup", window);
    expect(fixed.thumbs[1]!.style.backgroundColor).toBe("rgb(200, 200, 0)");
    expect(rgb(onValuesChange.mock.calls.at(-1)![0])).toEqual(["rgb(0, 0, 0)", "rgb(150, 200, 0)"]);
  });
});

describe("ColorArea glide and line", () => {
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const middle = (element: Element) => {
    const box = element.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const setup = (style: Record<string, string> = {}) => {
    const values = signal<string[]>(["rgb(0, 255, 0)", "rgb(200, 55, 0)", "rgb(255, 255, 0)"]);
    const solo = signal<number | undefined>(undefined);
    const { container } = render(() => (
      <ColorArea values={values} soloIndex={solo()} xChannel="red" yChannel="green" style={{ width: "255px", height: "255px", ...style }}>
        <ColorAreaLine />
        <ColorThumb index={0} />
        <ColorThumb index={1} />
        <ColorThumb index={2} />
      </ColorArea>
    ));
    const group = within(container as HTMLElement).getByRole("group");
    const box = group.getBoundingClientRect();
    const thumbs = [...group.querySelectorAll<HTMLElement>(".rv-ColorThumb")];
    const pieces = () => [...group.querySelectorAll<HTMLElement>(".rv-ColorAreaLine > span")];
    return { values, solo, group, thumbs, pieces, x: box.x, y: box.y };
  };
  /** The two ends of a piece, from its middle, its length and its turn. */
  const ends = (piece: HTMLElement) => {
    const { x, y } = middle(piece);
    const half = parseFloat(getComputedStyle(piece).width) / 2;
    const turn = (parseFloat(getComputedStyle(piece).rotate) * Math.PI) / 180;
    return [
      { x: x - Math.cos(turn) * half, y: y - Math.sin(turn) * half },
      { x: x + Math.cos(turn) * half, y: y + Math.sin(turn) * half },
    ] as const;
  };
  const expectOnThumbs = (pieces: HTMLElement[], thumbs: HTMLElement[]) => {
    pieces.forEach((piece, i) => {
      ends(piece).forEach((end, side) => {
        const thumb = middle(thumbs[i + side]!);
        expect(Math.hypot(end.x - thumb.x, end.y - thumb.y)).toBeLessThan(0.6);
      });
    });
  };

  it("runs from thumb to thumb, also with an inset and while one is dragged", () => {
    const { thumbs, pieces, x, y } = setup({ "--rv-color-area-inset": "15px" });
    expect(pieces()).toHaveLength(2);
    expectOnThumbs(pieces(), thumbs);
    const at = middle(thumbs[1]!);
    pointer("pointerdown", thumbs[1]!, { clientX: at.x, clientY: at.y });
    pointer("pointermove", window, { clientX: x + 60, clientY: y + 90 });
    expectOnThumbs(pieces(), thumbs);
    pointer("pointerup", window);
  });

  it("follows the list and folds up when one color is left in play", () => {
    const { values, solo, thumbs, pieces } = setup();
    values.set(["rgb(10, 10, 0)", "rgb(90, 200, 0)"]);
    expect(pieces()).toHaveLength(1);
    expectOnThumbs(pieces(), thumbs);
    solo.set(0);
    expect(parseFloat(getComputedStyle(pieces()[0]!).width)).toBe(0);
  });

  it("a press far away: the color changes at once, the thumb glides there and stops", async () => {
    const { values, group, thumbs, pieces, x, y } = setup({ "--rv-color-area-glide": "120ms" });
    const from = middle(thumbs[1]!);
    pointer("pointerdown", group, { clientX: x + 120, clientY: y + 235 });
    expect(rgb(values())[1]).toBe("rgb(120, 20, 0)");
    const first = middle(thumbs[1]!);
    expect(first.x).toBeCloseTo(from.x, 0);
    await frame();
    await frame();
    await frame();
    expectOnThumbs(pieces(), thumbs);
    // It follows the pointer meanwhile.
    pointer("pointermove", window, { clientX: x + 130, clientY: y + 235 });
    await expect.poll(() => Math.round(middle(thumbs[1]!).x - x)).toBe(130);
    pointer("pointerup", window);
  });

  it("letting go ends the glide", async () => {
    const { group, thumbs, x, y } = setup({ "--rv-color-area-glide": "5s" });
    pointer("pointerdown", group, { clientX: x + 120, clientY: y + 235 });
    await frame();
    await frame();
    pointer("pointerup", window);
    expect(Math.round(middle(thumbs[1]!).x - x)).toBe(120);
  });
});
