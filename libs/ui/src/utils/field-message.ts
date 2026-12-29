// The message of a field that comes, changes and goes with motion: the on-demand side of `@rivetjs/cdk/field-message`. It is asked for when a
// form is touched for the first time, so it is there when something is sent; a message that comes before that is there at once.
import type { FieldMessageMotion } from "@rivetjs/cdk/field-message";

let motion: FieldMessageMotion | undefined;
let asked: Promise<void> | undefined;
/** Messages that are in the page already. */
const waiting = new Set<() => void>();

/** `motion` of the cdk `FieldError`. */
export const moveFieldMessage: FieldMessageMotion = {
  watch(document) {
    asked ??= import("@rivetjs/cdk/field-message").then((module) => {
      motion = module.moveFieldMessage;
      for (const attach of waiting) attach();
      waiting.clear();
    });
    void asked.then(() => motion!.watch(document));
  },
  attach(element) {
    if (motion) return motion.attach(element);
    let attached: { destroy(): void } | undefined;
    const attach = (): void => void (attached = motion!.attach(element));
    waiting.add(attach);
    return {
      destroy() {
        waiting.delete(attach);
        attached?.destroy();
      },
    };
  },
};
