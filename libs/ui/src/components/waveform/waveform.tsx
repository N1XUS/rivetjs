import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ElementProps } from "../../utils/part-props.ts";
import type { WaveformRootProps } from "./props.ts";
import { WaveformLive } from "./root-live.tsx";
import { WaveformStatic } from "./root-static.tsx";
import { WaveformContext } from "./waveform-context.ts";
import { WaveformLiveBars } from "./waveform-live.tsx";
import { WaveformStaticBars } from "./waveform-static.tsx";

export type { WaveformRootProps } from "./props.ts";

/** Shows audio as bars: a recording with a position, or a voice now. */
export const WaveformRoot = (props: WaveformRootProps): JSX.Element =>
  props.variant === "live" ? <WaveformLive {...props} /> : <WaveformStatic {...props} />;

/** Props of the bars, which take every attribute of a `div`. */
export type WaveformBarsProps = ElementProps<"div">;

/** The bars, for a waveform with parts of yours next to them. */
export const WaveformBars = (props: WaveformBarsProps): JSX.Element => {
  const context = useContext(WaveformContext);
  return context.isLive ? <WaveformLiveBars {...props} /> : <WaveformStaticBars {...props} />;
};
