import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { HoldButton } from "@rivetjs/ui/hold-button";
import { PartyPopper, Rocket } from "lucide";

export const head = { title: "HoldButton: Custom Answer" };

// #region demo
let tries = 0;
/** Stands in for your server. */
const deploy = async () => {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (tries++ === 0) throw new Error("Tests are still running");
};

export function Deploy() {
  const problem = signal("");
  return (
    <div class="flex flex-col items-center gap-3">
      <HoldButton
        id="deploy"
        color="accent"
        size="lg"
        icon={<Icon icon={Rocket} />}
        doneIcon={<Icon icon={PartyPopper} />}
        labels={{ hint: "Hold to deploy", done: "On its way", failed: (error) => `Not deployed. ${(error as Error).message}` }}
        onHold={deploy}
        onStateChange={(state, error) => problem.set(state === "idle" && error ? (error as Error).message : "")}
      >
        Deploy to everyone
      </HoldButton>
      <p id="deploy-status" class="h-5 text-sm text-danger-soft-foreground">
        {problem()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Deploy />
    </div>
  );
}
