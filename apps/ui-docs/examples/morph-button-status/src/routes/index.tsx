import { MorphButton, type MorphButtonStatus } from "@rivetjs/ui/morph-button";
import { Segment } from "@rivetjs/ui/segment";
import { signal } from "@rivetjs/reactivity";

export const head = { title: "MorphButton: Your own status" };

const STATUSES: MorphButtonStatus[] = ["idle", "pending", "failed", "done"];

// #region demo
export function Publish() {
  // From your store or your route: the button shows what it is told.
  const status = signal<MorphButtonStatus>("idle");
  const share = signal(0);
  const show = (next: MorphButtonStatus) => {
    share.set(next === "pending" ? 64 : 0);
    status.set(next);
  };
  return (
    <div class="flex w-80 max-w-full flex-col items-center gap-16">
      <MorphButton
        id="publish"
        status={status}
        progress={share()}
        pendingLabel="Publishing"
        doneLabel="Published"
        failedLabel="Publish again"
        error="Two pages have no title yet."
        onPress={() => show("pending")}
      >
        Publish site
      </MorphButton>
      <Segment aria-label="Status" size="sm" selectedKey={status()} onSelectionChange={(key) => show(key as MorphButtonStatus)}>
        {STATUSES.map((name) => (
          <Segment.Item id={name}>{name}</Segment.Item>
        ))}
      </Segment>
    </div>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <Publish />
  </main>
);
