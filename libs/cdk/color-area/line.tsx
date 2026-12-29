// Rivet addition: the line through the thumbs of a ColorArea with several colors (`values`), in the order of the list.
// Every piece gets its two ends as `--rv-x1` … `--rv-y2` (0 to 1) and works its place out from them in CSS, so a style sheet
// that transitions these four numbers like the thumbs' `left` / `top` keeps the line on the thumbs.
import { useContext } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { InternalColorThumbContext } from "../color-thumb/index.tsx";

export interface ColorAreaLineProps {
  /** Class of the layer the pieces lie in. @default "rv-ColorAreaLine" */
  class?: string;
}

/** The line through the thumbs of a `ColorArea` with `values`. Put it before the thumbs; give its children a height and a color. */
export function ColorAreaLine(props: ColorAreaLineProps): JSX.Element {
  const ctx = useContext(InternalColorThumbContext);
  if (!ctx?.at || !ctx.count) throw new Error("ColorAreaLine must be rendered inside a ColorArea with `values`.");
  const { at, count } = ctx;
  const pieces = () => Array.from({ length: Math.max(0, count() - 1) }, (_, index) => index);
  const styleOf = (index: number) => {
    const a = at(index).place!();
    const b = at(index + 1).place!();
    return {
      "--rv-x1": `${a.x}`,
      "--rv-y1": `${a.y}`,
      "--rv-x2": `${b.x}`,
      "--rv-y2": `${b.y}`,
      position: "absolute",
      left: "calc(var(--rv-x1) * 100cqw)",
      top: "calc(var(--rv-y1) * 100cqh)",
      width: "hypot((var(--rv-x2) - var(--rv-x1)) * 100cqw, (var(--rv-y2) - var(--rv-y1)) * 100cqh)",
      transformOrigin: "0 50%",
      translate: "0 -50%",
      rotate: "atan2((var(--rv-y2) - var(--rv-y1)) * 100cqh, (var(--rv-x2) - var(--rv-x1)) * 100cqw)",
    };
  };
  return (
    <div
      class={props.class ?? "rv-ColorAreaLine"}
      aria-hidden="true"
      style={{ position: "absolute", inset: "var(--rv-color-area-inset, 0px)", containerType: "size", pointerEvents: "none" }}
    >
      <For each={pieces()} by={(index) => index}>
        {(index) => <span style={styleOf(index())} />}
      </For>
    </div>
  );
}
