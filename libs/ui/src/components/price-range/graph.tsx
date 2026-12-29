import { formatMoney } from "@rivetjs/cdk/money";
import { dotPaths, endsOf, formOf, graphPaths, PRICE_FORMS } from "@rivetjs/cdk/price-range";
import type { GraphPaths } from "@rivetjs/cdk/price-range";
import { untrack } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useRange } from "./context.ts";
import type { PriceRangeContextValue, PriceRangeEnd } from "./context.ts";
import type { DivProps } from "./props.ts";

const SLOTS = priceRangeVariants();

/** What the content of a handle gets. */
export interface PriceRangeHandleState {
  /** Whether it is the handle of the lowest price or of the highest. */
  end: PriceRangeEnd;
  /** The price as text: `€20`, and `€200+` for the end without a limit. */
  price: () => string;
  /** Whether a finger holds this handle, or the part between the two. */
  isHeld: () => boolean;
}

/** What can stand on a handle: an element, or a function that draws one for each end. */
type HandleContent = Content | ((state: PriceRangeHandleState) => Content);

/** Props of the graph with its two handles. */
export interface PriceRangeGraphProps extends Omit<DivProps, "children"> {
  /** On both handles, the price in a bubble for example. It moves with them; the slider in the handle stays. */
  handle?: HandleContent;
}

/** Draws the products and the range on them, twice: in grey, and in color between the handles. */
export const PriceRangeGraph = (props: PriceRangeGraphProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "handle", "onPointerDown", "ref", "style"]);
  const context = useRange("PriceRange.Graph");
  const { connectGraph, controller, shelf } = context;
  const first = untrack(() => firstPicture(context));
  return (
    <div
      data-slot="price-range-graph"
      {...rest}
      ref={(element) => {
        bindRef(element, local.ref as never);
        connectGraph();
      }}
      class={composeSlotClassName(SLOTS.graph, local.class)}
      data-price-graph=""
      style={{
        "--price-columns": String(shelf().counts.length),
        "--price-most": String(shelf().most),
        ...((local.style as object | undefined) ?? {}),
      }}
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) controller()?.press(event);
      }}
    >
      <div aria-hidden="true" class={SLOTS.plot()} data-price-plot="">
        <svg class={SLOTS.layer()} data-price-base="" preserveAspectRatio="none" viewBox="0 0 1000 1000">
          <ShapePaths paths={first.paths} />
        </svg>
        <svg class={SLOTS.layer()} data-price-lit="" preserveAspectRatio="none" viewBox="0 0 1000 1000">
          <ShapePaths paths={first.paths} />
        </svg>
        <svg
          class={SLOTS.dots()}
          data-price-dots=""
          preserveAspectRatio="none"
          viewBox={`0 0 ${shelf().counts.length} ${shelf().most}`}
        >
          <path data-price-out="" d={first.dots?.[0] ?? ""} />
          <path data-price-in="" d={first.dots?.[1] ?? ""} />
        </svg>
      </div>
      <div aria-hidden="true" class={SLOTS.rail()} />
      <div aria-hidden="true" class={SLOTS.fill()} data-price-fill="" />
      <GraphHandle end="from" content={local.handle} />
      <GraphHandle end="to" content={local.handle} />
    </div>
  );
};

/** What the graph shows at rest: the hill or the bars, or the dots. */
interface FirstPicture {
  /** The paths of the hill or the bars. */
  paths?: GraphPaths;
  /** The dots outside the range, and those in it. */
  dots?: [out: string, lit: string];
}

/** Draws the graph once, as the page has it before the first touch. From then on the behaviour writes the paths. */
const firstPicture = ({ form, range, shelf }: PriceRangeContextValue): FirstPicture => {
  const drawnAs = formOf(shelf(), form());
  if (drawnAs === "dots") return { dots: dotPaths(shelf(), range.value()) };
  return { paths: graphPaths(shelf(), PRICE_FORMS.indexOf(drawnAs)) };
};

/** Props of the paths in one of the two pictures. */
interface ShapePathsProps {
  /** The hill or the bars. Without them all paths are empty. */
  paths: GraphPaths | undefined;
}

/** The three paths of one picture, grey or in color. */
const ShapePaths = ({ paths }: ShapePathsProps): JSX.Element => (
  <>
    <path data-price-area="" d={paths?.area ?? ""} style={{ opacity: String(paths?.areaOpacity ?? 0) }} />
    <path data-price-solid="" d={paths?.solid ?? ""} style={{ opacity: String(paths?.solidOpacity ?? 0) }} />
    <path data-price-line="" d={paths?.line ?? ""} style={{ opacity: String(paths?.lineOpacity ?? 0) }} />
  </>
);

/** Props of one handle on the rail. */
interface GraphHandleProps {
  /** Whether it moves the lowest price or the highest. */
  end: PriceRangeEnd;
  /** What the app has put on it, if anything. */
  content: HandleContent;
}

/** One handle, with a native slider in it for keys and screen readers. */
const GraphHandle = (props: GraphHandleProps): JSX.Element => {
  const { held, isDisabled, label, money, range, scale } = useRange("PriceRange.Graph");
  const end = untrack(() => props.end);
  const index = end === "from" ? 0 : 1;
  const first = untrack(() => {
    const price = range.value()[index];
    const noLimit = label(end === "from" ? "noLowerLimit" : "noUpperLimit");
    return {
      text: price === null ? noLimit : formatMoney(price, { ...money(), trimZeros: true }),
      value: endsOf(range.value(), scale())[index],
    };
  });
  return (
    <div class={SLOTS.handle()} data-price-handle={end} data-slot="price-range-handle">
      <input
        type="range"
        dir="ltr"
        aria-label={label(end)}
        aria-valuetext={first.text}
        class={SLOTS.slider()}
        data-price-input=""
        data-rk="ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End"
        data-slot="price-range-slider"
        disabled={isDisabled()}
        min={scale().min}
        max={scale().max}
        step={1}
        value={first.value}
      />
      {props.content === undefined ? null : (
        <span aria-hidden="true" class={SLOTS.tip()} data-slot="price-range-tip">
          {renderChildren(props.content, {
            end,
            price: end === "from" ? range.from : range.to,
            isHeld: () => held() === end || held() === "both",
          })}
        </span>
      )}
    </div>
  );
};
