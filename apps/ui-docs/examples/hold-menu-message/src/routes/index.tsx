import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { Copy, Pin } from "lucide";

export const head = { title: "HoldMenu: Links and Buttons Inside" };

// #region demo
export function Message() {
  const said = signal("Nothing chosen yet");
  return (
    <div class="grid w-full max-w-sm gap-6">
      <ChatMessage.Assistant>
        <HoldMenu>
          <div class="flex items-center gap-1">
            <HoldMenu.Area class="rounded-3xl">
              <ChatMessage.Bubble class="max-w-none">
                Meet at the old pier at nine.{" "}
                <a
                  id="route"
                  href="#map"
                  class="font-medium text-accent-soft-foreground underline"
                  onClick={(event) => {
                    event.preventDefault();
                    said.set("Opening the map");
                  }}
                >
                  Show the way
                </a>
              </ChatMessage.Bubble>
            </HoldMenu.Area>
            <HoldMenu.Button aria-label="Actions for the message" />
          </div>
          <HoldMenu.Menu aria-label="Message">
            <HoldMenu.Item icon={<Icon icon={Copy} />} onAction={() => said.set("Copied")}>
              Copy
            </HoldMenu.Item>
            <HoldMenu.Item icon={<Icon icon={Pin} />} onAction={() => said.set("Pinned")}>
              Pin
            </HoldMenu.Item>
          </HoldMenu.Menu>
        </HoldMenu>
      </ChatMessage.Assistant>
      <p id="said" role="status" class="text-sm text-muted">
        {said()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Message />
    </div>
  );
}
