import { signal } from "@rivetjs/reactivity";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { MorphButton, type MorphButtonStatus } from "@rivetjs/ui/morph-button";

export const head = { title: "MorphButton: In a form" };

// #region demo
export function Invite() {
  const status = signal<MorphButtonStatus>("idle");
  const sent = signal("");

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget as HTMLFormElement).get("email"));
    status.set("pending");
    // Stands for your request.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    status.set("done");
    sent.set(`Sent to ${email}`);
    setTimeout(() => status.set("idle"), 1700);
  };

  return (
    <form class="flex w-full max-w-sm flex-col gap-3" onSubmit={submit}>
      <Label for="email">Invite by email</Label>
      <Input id="email" name="email" type="email" required placeholder="maya@example.com" />
      <div class="flex items-center gap-4">
        <MorphButton id="invite" align="start" status={status} labels={{ pending: "Sending", done: "Sent" }} buttonProps={{ type: "submit" }}>
          Send invite
        </MorphButton>
        <span id="sent" class="text-sm text-muted" role="status">
          {sent()}
        </span>
      </div>
    </form>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <Invite />
  </main>
);
