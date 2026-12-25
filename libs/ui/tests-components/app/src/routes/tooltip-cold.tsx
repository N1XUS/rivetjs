// A page whose only tooltip is closed: nothing of its motion is loaded before the first hover (`tooltip.test.ts`).
import { Button } from "@rivetjs/ui/button";
import { Tooltip } from "@rivetjs/ui/tooltip";

export default function TooltipColdStory() {
  return (
    <main style={{ padding: "80px" }}>
      <Tooltip delay={0}>
        <Button id="tc-hover">Hover</Button>
        <Tooltip.Content id="tc-hover-tip">Hover tip</Tooltip.Content>
      </Tooltip>
    </main>
  );
}
