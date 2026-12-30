import { composeTwRenderProps } from "./compose.tsx";
import { hasLiveProp, liveClass } from "./live.tsx";

/** The props of a field that decide on its class. */
interface FieldLook {
  /** The class of the app, a text or a function of the state. */
  class?: unknown;
  /** The field takes the whole width of its parent. */
  fullWidth?: boolean;
}

/** Gives a whole field its class, ours and the app's together: `fieldClass(local, dateFieldVariants)`. */
export function fieldClass<V>(local: FieldLook, variants: (look: { fullWidth?: boolean }) => string): string | ((values: V) => string) {
  /** The class for the width the field has now. */
  const classOf = () => composeTwRenderProps(local.class as never, variants({ fullWidth: local.fullWidth })) as string | ((values: V) => string);
  return liveClass<V>(hasLiveProp(local, ["class", "fullWidth"]), classOf);
}
