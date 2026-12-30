// What the groups that look like one field have in common: the class of the frame and the places around the input.
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName, composeTwRenderProps } from "./compose.tsx";
import type { DOMRenderProps } from "./dom.tsx";
import { dom } from "./dom.tsx";
import { hasLiveProp, liveClass, splitLive } from "./live.tsx";

/** The class of one part, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** The parts every group has. */
type SharedPart = "base" | "input" | "prefix" | "suffix";

/** The parts that only a date or time has: one place such as the month, and the box around two inputs. */
type DatePart = "inputContainer" | "segment";

/** What a group shares with its parts. Empty for parts that stand outside of one. */
export interface InputFrame {
  /** Whether width or colour can change later. Parts then work their class out anew each time. */
  isLive?: boolean;
  /** The classes of the parts for the look the group has now. */
  slots?: () => Record<SharedPart, SlotClass> & Partial<Record<DatePart, SlotClass>>;
}

/** Connects a group with the parts inside. */
export const InputFrameContext = createContext<InputFrame>({});

/** Gives the frame or a part its class, ours and the app's together: `frameClass(local, frame, "input")`. */
export function frameClass<V>(local: { class?: unknown }, frame: InputFrame, part: SharedPart | DatePart): string | ((values: V) => string) {
  /** The class for the look the group has now. */
  const classOf = () => composeTwRenderProps(local.class as never, frame.slots?.()[part]?.()) as string | ((values: V) => string);
  return liveClass<V>(frame.isLive || hasLiveProp(local, ["class"]), classOf);
}

/** Props of a place in the frame that is drawn as a `div` or as an element of the app. */
export interface FramePartProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<E, undefined> {
  /** What stands in this place, such as an icon, a unit or a small button. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a place that is drawn as a `div`, together with everything a `div` takes. */
type DivPartProps = FramePartProps & Omit<JSX.IntrinsicElements["div"], keyof FramePartProps>;

/** Makes a place of the frame: `framePart("prefix", "date-input-group-prefix")`. */
export const framePart =
  (part: SharedPart | DatePart, dataSlot: string) =>
  <E extends keyof JSX.IntrinsicElements = "div">(props: FramePartProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
    const [local, rest] = splitLive(props as DivPartProps, ["children", "class"]);
    const frame = useContext(InputFrameContext);

    return (
      <dom.div class={composeSlotClassName(frame.slots?.()[part], local.class)} data-slot={dataSlot} {...(rest as object)}>
        {local.children}
      </dom.div>
    );
  };
