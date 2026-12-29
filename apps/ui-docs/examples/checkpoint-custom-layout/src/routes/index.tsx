import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Checkpoint, useCheckpoint } from "@rivetjs/ui/checkpoint";
import { History } from "lucide";

export const head = { title: "Checkpoint: Custom Layout" };

// #region demo
function OwnLine() {
  const { bringBack, goBack, isBack } = useCheckpoint();
  return (
    <Checkpoint.Line class="gap-3">
      <Icon icon={History} size={16} />
      <span>Before the budget</span>
      <span class="h-px flex-1 bg-separator" />
      <Button id="back" size="sm" variant="tertiary" onPress={() => (isBack() ? bringBack() : goBack())}>
        {isBack() ? "Undo" : "Start here again"}
      </Button>
    </Checkpoint.Line>
  );
}

export function Named() {
  return (
    <Checkpoint class="max-w-md text-[15px] leading-[22px]">
      <OwnLine />
      <Checkpoint.Later>
        <p class="m-0 py-3">Then camp two nights. That saves €120.</p>
      </Checkpoint.Later>
    </Checkpoint>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Named />
    </div>
  );
}
