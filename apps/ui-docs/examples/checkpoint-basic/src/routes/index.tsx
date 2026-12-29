import { Checkpoint } from "@rivetjs/ui/checkpoint";

export const head = { title: "Checkpoint: Usage" };

// #region demo
function Mine(props: { children: string }) {
  return <p class="m-0 ms-auto mb-3 w-fit max-w-[85%] rounded-[19px] bg-default px-3.5 py-2">{props.children}</p>;
}

export function Trip() {
  return (
    <div class="w-full max-w-md text-[15px] leading-[22px]">
      <Mine>Three days on Vis, by bike</Mine>
      <p class="m-0">Komiža first, then the south coast. 62 km in all.</p>
      <Checkpoint count={3} time="14:02">
        <Checkpoint.Line />
        <Checkpoint.Later>
          <Mine>Make it cheaper</Mine>
          <p class="m-0 mb-3">Then camp two nights. That saves €120.</p>
          <Mine>No camping, please</Mine>
        </Checkpoint.Later>
      </Checkpoint>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Trip />
    </div>
  );
}
