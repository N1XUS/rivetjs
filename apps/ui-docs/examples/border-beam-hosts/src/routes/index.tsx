import { Avatar } from "@rivetjs/ui/avatar";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";

export const head = { title: "BorderBeam: Any host" };

// #region demo
function Hosts() {
  return (
    <div class="flex flex-wrap items-center justify-center gap-6">
      <Button id="upgrade" variant="outline">
        <BorderBeam look="glow" size={0.6} />
        See the new plan
      </Button>
      <Chip id="live">
        <BorderBeam look="glow" size={0.4} palette="ember" speed={1.5} />
        Live now
      </Chip>
      <Avatar id="speaker" size="lg">
        <Avatar.Fallback>MK</Avatar.Fallback>
        {/* The fallback has its own background: lift the light above it. */}
        <BorderBeam class="z-1" look="glow" size={0.5} palette="ocean" motion="pulse" />
      </Avatar>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Hosts />
    </div>
  );
}
