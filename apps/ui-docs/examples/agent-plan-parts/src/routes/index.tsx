import { signal } from "@rivetjs/reactivity";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import { Button } from "@rivetjs/ui/button";
import { DescriptionList } from "@rivetjs/ui/description-list";

export const head = { title: "AgentPlan: From parts" };

// #region demo
function TripPlan() {
  const isBooked = signal(false);
  return (
    <AgentPlan.Root
      id="trip"
      class="max-w-md"
      title="Plan the trip to Lisbon"
      isCollapsible={false}
      status={isBooked() ? "running" : "waiting"}
      completed={isBooked() ? 2 : 1}
      total={3}
    >
      <AgentPlan.Header />
      <AgentPlan.Progress />
      <AgentPlan.Content>
        <AgentPlan.List>
          <AgentPlan.Item title="Compare trains and flights" status="done" />
          <AgentPlan.Item title="Book the flight" status={isBooked() ? "done" : "waiting"}>
            <DescriptionList>
              <DescriptionList.Item>
                <DescriptionList.Term>Friday, 09:40</DescriptionList.Term>
                <DescriptionList.Details>$184</DescriptionList.Details>
              </DescriptionList.Item>
            </DescriptionList>
            <Button class="mt-3" size="sm" onPress={() => isBooked.set(true)}>
              Book it
            </Button>
          </AgentPlan.Item>
          <AgentPlan.Item title="Find a hotel near the river" status={isBooked() ? "running" : "pending"} />
        </AgentPlan.List>
      </AgentPlan.Content>
    </AgentPlan.Root>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <TripPlan />
    </div>
  );
}
