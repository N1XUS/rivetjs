import { Icon } from "@rivetjs/kit/icon";
import { SwipeActions, useSwipeActions } from "@rivetjs/ui/swipe-actions";
import { Ellipsis, Mail, Phone } from "lucide";

export const head = { title: "SwipeActions: Custom Action" };

// #region demo
/** Swiping is hidden. This shows that there is something, and works with a mouse and a keyboard. */
const More = () => {
  const { side, open, close } = useSwipeActions();
  return (
    <button
      type="button"
      id="nora-more"
      class="grid size-11 cursor-(--cursor-interactive) place-items-center rounded-full text-muted"
      aria-label="Ways to reach Nora Berg"
      aria-expanded={side() === "end"}
      onClick={() => (side() ? close() : open("end"))}
    >
      <Icon icon={Ellipsis} class="size-5" />
    </button>
  );
};

export function Person() {
  return (
    <SwipeActions id="nora" class="w-full max-w-sm rounded-2xl shadow-surface">
      <SwipeActions.End>
        <SwipeActions.Action
          color="accent"
          icon={<Icon icon={Mail} />}
          aria-label="Write to Nora Berg"
          render={(props) => <a {...props} href="mailto:nora@example.com" />}
        >
          Mail
        </SwipeActions.Action>
        <SwipeActions.Action
          color="success"
          icon={<Icon icon={Phone} />}
          aria-label="Call Nora Berg"
          render={(props) => <a {...props} href="tel:+4520123456" />}
        >
          Call
        </SwipeActions.Action>
      </SwipeActions.End>
      <SwipeActions.Content class="flex items-center justify-between py-2 pe-2">
        <div>
          <p class="text-sm font-medium">Nora Berg</p>
          <p class="text-sm text-muted">Stage, until Friday</p>
        </div>
        <More />
      </SwipeActions.Content>
    </SwipeActions>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Person />
    </div>
  );
}
