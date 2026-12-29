import { Chip } from "@rivetjs/ui/chip";
import { ModelPicker } from "@rivetjs/ui/model-picker";

export const head = { title: "ModelPicker: Custom row" };

// #region demo
const models = [
  { id: "quick", name: "Quick", description: "Answers in about a second", price: "€" },
  { id: "deep", name: "Deep", description: "For hard questions", price: "€€€" },
];
const priceOf = (id: string) => models.find((model) => model.id === id)?.price;

function CustomRow() {
  return (
    <ModelPicker models={models} levels={null}>
      <ModelPicker.Trigger>{(picker) => `Answered by ${picker.model().name}`}</ModelPicker.Trigger>
      <ModelPicker.Popover placement="top">
        <ModelPicker.List>
          {(model) => (
            <ModelPicker.Item model={model}>
              <span class="flex-1 font-medium">{model.name}</span>
              <Chip size="sm">{priceOf(model.id)}</Chip>
            </ModelPicker.Item>
          )}
        </ModelPicker.List>
      </ModelPicker.Popover>
    </ModelPicker>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-end justify-center p-6 pt-80">
      <CustomRow />
    </div>
  );
}
