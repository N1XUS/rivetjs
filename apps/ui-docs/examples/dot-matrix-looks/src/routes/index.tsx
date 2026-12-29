import { simulateVoice } from "@rivetjs/cdk/voice";
import { Card } from "@rivetjs/ui/card";
import { DotMatrix } from "@rivetjs/ui/dot-matrix";

export const head = { title: "DotMatrix: Looks" };

// #region demo
function Looks() {
  return (
    <div class="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <Card id="fine" class="min-h-44">
        <DotMatrix voice={simulateVoice()} />
        <Card.Header>
          <Card.Title>Dither</Card.Title>
        </Card.Header>
      </Card>
      <Card id="large" class="min-h-44">
        <DotMatrix voice={simulateVoice({ seed: 1 })} dotSize={2} palette="brand" />
        <Card.Header>
          <Card.Title>Dither, dots twice as large</Card.Title>
        </Card.Header>
      </Card>
      <Card id="pixel" class="min-h-44">
        <DotMatrix voice={simulateVoice({ seed: 2 })} look="pixel" palette="ember" />
        <Card.Header>
          <Card.Title>Pixel</Card.Title>
        </Card.Header>
      </Card>
      <Card id="glow" class="min-h-44">
        <DotMatrix voice={simulateVoice({ seed: 3 })} look="glow" palette="ocean" />
        <Card.Header>
          <Card.Title>Glow</Card.Title>
        </Card.Header>
      </Card>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Looks />
    </div>
  );
}
