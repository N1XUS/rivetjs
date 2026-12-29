import { signal } from "@rivetjs/reactivity";
import { Checkpoint } from "@rivetjs/ui/checkpoint";

export const head = { title: "Checkpoint: Controlled" };

// #region demo
function Mine(props: { children: string }) {
  return <p class="m-0 ms-auto mb-3 w-fit max-w-[85%] rounded-[19px] bg-default px-3.5 py-2">{props.children}</p>;
}

export function Controlled() {
  const isBack = signal(false);
  return (
    <div class="w-full max-w-md text-[15px] leading-[22px]">
      <p class="m-0">Komiža first, then the south coast. 62 km in all.</p>
      <Checkpoint count={1} isBack={isBack} time="14:02">
        <Checkpoint.Line />
        <Checkpoint.Later>
          <Mine>Make it cheaper</Mine>
        </Checkpoint.Later>
      </Checkpoint>
      <p id="next" class="m-0 mt-4 text-sm text-muted">
        Your next message {isBack() ? "goes on from 14:02" : "comes after the last one"}.
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Controlled />
    </div>
  );
}
