import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { DotMatrix } from "@rivetjs/ui/dot-matrix";
import { Mic, MicOff, Phone, PhoneOff } from "lucide";

export const head = { title: "DotMatrix: Call Card" };

// #region demo
function CallCard() {
  const isOnCall = signal(true);
  const isMuted = signal(false);
  return (
    <Card id="call" class="min-h-80 w-full max-w-xs justify-between">
      <DotMatrix isActive={isOnCall()} voice={simulateVoice({ seed: 2 })} palette="ocean" size={1.1} />
      <Card.Header class="items-center gap-3 pt-4 text-center">
        <Avatar size="lg">
          <Avatar.Fallback>NK</Avatar.Fallback>
        </Avatar>
        <Card.Title>Nadia Kowalska</Card.Title>
        <p id="call-status" role="status" class="text-sm">
          {isOnCall() ? (isMuted() ? "You are muted" : "On the call") : "Call ended"}
        </p>
      </Card.Header>
      <Card.Footer class="justify-center gap-3">
        {isOnCall() ? (
          <>
            <Button id="mute" isIconOnly variant="secondary" aria-label={isMuted() ? "Turn microphone on" : "Mute"} onPress={() => isMuted.set(!isMuted())}>
              {isMuted() ? <Icon icon={MicOff} size={16} /> : <Icon icon={Mic} size={16} />}
            </Button>
            <Button id="hang-up" isIconOnly variant="danger" aria-label="Hang up" onPress={() => isOnCall.set(false)}>
              <Icon icon={PhoneOff} size={16} />
            </Button>
          </>
        ) : (
          <Button id="call-again" variant="secondary" onPress={() => isOnCall.set(true)}>
            <Icon icon={Phone} size={16} />
            Call again
          </Button>
        )}
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CallCard />
    </div>
  );
}
