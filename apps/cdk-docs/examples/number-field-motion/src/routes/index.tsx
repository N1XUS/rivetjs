import { Button } from "@rivetjs/cdk/button";
import { Group } from "@rivetjs/cdk/group";
import { Input } from "@rivetjs/cdk/input";
import { Label } from "@rivetjs/cdk/label";
import { heldStep, holdNumber, nudgeInput, NumberField, pullNumber, rollInput, settleInput, type NumberFieldMotion } from "@rivetjs/cdk/number-field";
import { Minus, Plus } from "lucide";
import { Icon } from "../components/Icon.tsx";

export const head = { title: "NumberField motion" };

// #region demo
const MOTION: NumberFieldMotion = {
  // One step at a time, after ten steps five at once, later ten.
  hold: (press, button, number) => holdNumber(press, button, { ...number, class: "above", turn: (n) => number.step(heldStep(n)) }),
  roll: rollInput,
  settle: settleInput,
  refuse: nudgeInput,
  pull: pullNumber,
};

export default function MovingNumberField() {
  return (
    <div class="demo" id="width-field">
      <NumberField name="width" defaultValue={100} minValue={0} maxValue={2000} motion={MOTION}>
        <Label>Width</Label>
        <Group>
          <Button slot="decrement">
            <Icon icon={Minus} />
          </Button>
          <Input />
          <Button slot="increment">
            <Icon icon={Plus} />
          </Button>
        </Group>
      </NumberField>
    </div>
  );
}
// #endregion
