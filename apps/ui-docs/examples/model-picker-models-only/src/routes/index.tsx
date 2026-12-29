import { ModelPicker } from "@rivetjs/ui/model-picker";

export const head = { title: "ModelPicker: Models only" };

// #region demo
const models = [
  { id: "scan", name: "Scan", description: "Reads receipts and letters" },
  { id: "talk", name: "Talk", description: "For calls and dictation" },
  { id: "draw", name: "Draw", description: "Not in your plan", isDisabled: true },
];

function ModelsOnly() {
  return <ModelPicker models={models} levels={null} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-end justify-center p-6 pt-80">
      <ModelsOnly />
    </div>
  );
}
