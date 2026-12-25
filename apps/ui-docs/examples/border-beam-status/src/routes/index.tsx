import { onCleanup, signal } from "@rivetjs/reactivity";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "BorderBeam: Status" };

// #region demo
type Step = "ready" | "running" | "done" | "failed";

const TEXT: Record<Step, string> = {
  ready: "contacts.csv is ready to import.",
  running: "Importing 1,284 contacts…",
  done: "1,284 contacts imported.",
  failed: "Row 212 has no email address. Nothing was imported.",
};

function ImportCard() {
  const step = signal<Step>("ready");
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  const run = (result: Step) => {
    clearTimeout(timer);
    step.set("running");
    timer = setTimeout(() => step.set(result), 1800);
  };
  return (
    <Card id="import" class="w-full max-w-sm">
      <BorderBeam isActive={step() !== "ready"} status={step() === "done" ? "success" : step() === "failed" ? "error" : "active"} />
      <Card.Header>
        <Card.Title>Import contacts</Card.Title>
        <Card.Description id="import-status" role="status">
          {TEXT[step()]}
        </Card.Description>
      </Card.Header>
      <Card.Footer class="flex gap-2">
        <Button id="import-run" isDisabled={step() === "running"} onPress={() => run("done")}>
          Import
        </Button>
        <Button id="import-fail" variant="secondary" isDisabled={step() === "running"} onPress={() => run("failed")}>
          Import a broken file
        </Button>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ImportCard />
    </div>
  );
}
