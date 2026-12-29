import { Icon } from "@rivetjs/kit/icon";
import { MorphButton } from "@rivetjs/ui/morph-button";
import { Rocket } from "lucide";

export const head = { title: "MorphButton: Tailwind CSS" };

// #region demo
const shape = "[--morph-button-height:2.5rem] [--morph-button-padding:1rem] [--morph-button-corner:0.625rem]";
const colors = "[--morph-button-background:var(--color-violet-700)] [--morph-button-foreground:var(--color-white)]";

export function Deploy() {
  return (
    <MorphButton
      id="deploy"
      class={`font-mono text-sm ${shape} ${colors}`}
      icon={<Icon icon={Rocket} />}
      labels={{ pending: "Deploying", done: "Live" }}
      onPress={() => new Promise((resolve) => setTimeout(resolve, 1400))}
      buttonProps={{ class: "rounded-[0.625rem] tracking-tight" }}
    >
      Deploy
    </MorphButton>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <Deploy />
  </main>
);
