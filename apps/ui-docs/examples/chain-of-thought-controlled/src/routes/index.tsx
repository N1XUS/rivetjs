import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { ChainOfThought } from "@rivetjs/ui/chain-of-thought";

export const head = { title: "ChainOfThought: Controlled" };

// #region demo
function TwoAnswers() {
  const one = signal(false);
  const two = signal(false);
  const areOpen = () => one() && two();
  const toggle = () => {
    const next = !areOpen();
    one.set(next);
    two.set(next);
  };
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <Button id="all" size="sm" variant="secondary" onPress={toggle}>
        {areOpen() ? "Hide the steps" : "Show the steps"}
      </Button>
      <ChainOfThought id="one" isExpanded={one}>
        <ChainOfThought.Trigger label="Compared 4 trains in" duration={6000} />
        <ChainOfThought.Content>
          <ChainOfThought.Steps>
            <ChainOfThought.Step label="Checked the timetable" detail="4 trains" />
            <ChainOfThought.Step label="Left out the night train" />
          </ChainOfThought.Steps>
        </ChainOfThought.Content>
      </ChainOfThought>
      <ChainOfThought id="two" isExpanded={two}>
        <ChainOfThought.Trigger label="Looked for rooms in" duration={9000} />
        <ChainOfThought.Content>
          <ChainOfThought.Steps>
            <ChainOfThought.Step label="Searched near the station" detail="12 hotels" />
          </ChainOfThought.Steps>
        </ChainOfThought.Content>
      </ChainOfThought>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <TwoAnswers />
    </div>
  );
}
